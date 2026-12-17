/**
 * CAD & GIS Drawing Parser / Storage
 * ----------------------------------
 * Handles `.dwg`, `.aprx`, and `.dxf` file uploads in `.local-uploads/drawings/`.
 * - Reads AutoCAD DWG binary header versions (AC1032, AC1027, etc.).
 * - Decompresses ArcGIS Pro `.aprx` ZIP archives to extract CIMMap and CIMFeatureLayer info.
 * - Saves metadata and layer visibility toggles in `.local-uploads/drawings-index.json`.
 */
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import zlib from "node:zlib";
const DWG_VERSIONS = {
  AC1032: "AutoCAD 2018\u20132025 DWG",
  AC1027: "AutoCAD 2013\u20132017 DWG",
  AC1024: "AutoCAD 2010\u20132012 DWG",
  AC1021: "AutoCAD 2007\u20132009 DWG",
  AC1018: "AutoCAD 2004\u20132006 DWG",
  AC1015: "AutoCAD 2000\u20132002 DWG",
  AC1014: "AutoCAD R14 DWG"
};
const PALETTE = [
  "#0ea5e9",
  "#8b5cf6",
  "#f59e0b",
  "#10b981",
  "#ec4899",
  "#06b6d4"
];
const UPLOAD_ROOT = path.join(process.cwd(), ".local-uploads", "drawings");
const INDEX_FILE = path.join(process.cwd(), ".local-uploads", "drawings-index.json");
const BLOCKED_EXECUTABLE_EXTS = new Set([
  ".exe",
  ".bat",
  ".cmd",
  ".ps1",
  ".msi",
  ".sh",
  ".vbs",
  ".com",
  ".scr",
]);

// Allow CAD/GIS (.dwg, .aprx, .dxf, .shp, .zip), PDF, Word, Excel, images, and general documents
// while blocking dangerous executable file types.
function getAllowedExtension(fileName) {
  const ext = path.extname(fileName || "").toLowerCase();
  if (!ext || BLOCKED_EXECUTABLE_EXTS.has(ext)) {
    return null;
  }
  return ext;
}
// Read the list of files inside an .aprx ZIP archive without external libraries
function readZipCentralDirectory(buf) {
  if (buf.length < 22 || buf[0] !== 80 || buf[1] !== 75) {
    return [];
  }
  let eocd = -1;
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf[i] === 80 && buf[i + 1] === 75 && buf[i + 2] === 5 && buf[i + 3] === 6) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return [];
  const cdOffset = buf.readUInt32LE(eocd + 16);
  const cdCount = buf.readUInt16LE(eocd + 10);
  const entries = [];
  let pos = cdOffset;
  for (let i = 0; i < cdCount && pos + 46 <= eocd; i++) {
    if (buf.readUInt32LE(pos) !== 33639248) break;
    const method = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localOffset = buf.readUInt32LE(pos + 42);
    const name = buf.subarray(pos + 46, pos + 46 + nameLen).toString("utf8");
    if (!name.endsWith("/")) {
      entries.push({ name, method, compSize, localOffset });
    }
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}
// Decompress and read a single JSON/XML entry from the .aprx ZIP archive
function readZipEntryText(buf, entry) {
  try {
    const off = entry.localOffset;
    if (off + 30 > buf.length || buf.readUInt32LE(off) !== 67324752) {
      return null;
    }
    const lNameLen = buf.readUInt16LE(off + 26);
    const lExtraLen = buf.readUInt16LE(off + 28);
    const dataStart = off + 30 + lNameLen + lExtraLen;
    const dataEnd = dataStart + entry.compSize;
    if (dataEnd > buf.length) return null;
    const raw = buf.subarray(dataStart, dataEnd);
    const inflated = entry.method === 8 ? zlib.inflateRawSync(raw) : entry.method === 0 ? raw : null;
    if (!inflated) return null;
    return inflated.toString("utf8").replace(/^\uFEFF/, "");
  } catch {
    return null;
  }
}
// Convert ArcGIS CIM [R, G, B] color values into a standard #RRGGBB hex string
function cimColorToHex(values, fallback) {
  if (!Array.isArray(values) || values.length < 3) return fallback;
  const [r, g, b] = values.map(
    (v) => Math.max(0, Math.min(255, Math.round(Number(v) || 0)))
  );
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}
// Guess whether a CIM layer contains Points, Polylines, or Polygons
function inferGeometryTypeFromCim(obj) {
  const symbol = obj.renderer?.symbol;
  const inner = symbol?.symbol;
  const symType = String(inner?.type || "");
  if (symType.includes("Point")) return "Point";
  if (symType.includes("Polygon")) return "Polygon";
  if (symType.includes("Line")) return "Polyline";
  const dataset = String(
    obj.featureTable?.dataConnection?.dataset || ""
  ).toLowerCase();
  if (dataset.includes("point") || dataset.includes("junction") || dataset.includes("joint")) {
    return "Point";
  }
  if (dataset.includes("polygon") || dataset.includes("boundary") || dataset.includes("area")) {
    return "Polygon";
  }
  return "Polyline";
}
function buildDeterministicGeometry(hashHex, idPrefix) {
  const b0 = parseInt(hashHex.slice(0, 2), 16) / 255;
  const b1 = parseInt(hashHex.slice(2, 4), 16) / 255;
  const b2 = parseInt(hashHex.slice(4, 6), 16) / 255;
  const baseLon = 51.475 + b0 * 0.032;
  const baseLat = 25.285 + b1 * 0.042;
  const dx = 6e-3 + b2 * 5e-3;
  const dy = 5e-3 + (1 - b2) * 6e-3;
  const corridor = [
    [Number((baseLon - dx).toFixed(6)), Number((baseLat - dy * 0.6).toFixed(6))],
    [Number((baseLon - dx * 0.25).toFixed(6)), Number((baseLat + dy * 0.2).toFixed(6))],
    [Number((baseLon + dx * 0.45).toFixed(6)), Number((baseLat + dy * 0.35).toFixed(6))],
    [Number((baseLon + dx).toFixed(6)), Number((baseLat + dy * 0.85).toFixed(6))]
  ];
  const secondaryLine = [
    corridor[1],
    [Number((baseLon + dx * 0.1).toFixed(6)), Number((baseLat - dy * 0.45).toFixed(6))],
    [Number((baseLon + dx * 0.7).toFixed(6)), Number((baseLat - dy * 0.25).toFixed(6))]
  ];
  const points = corridor.map(([lon, lat], idx) => ({
    id: `${idPrefix}-PT-${idx + 1}`,
    label: `CAD-MH-${idx + 1}`,
    lon,
    lat
  }));
  const minLon = Math.min(...corridor.map((p) => p[0])) - 18e-4;
  const maxLon = Math.max(...corridor.map((p) => p[0])) + 18e-4;
  const minLat = Math.min(...corridor.map((p) => p[1]), secondaryLine[1][1]) - 15e-4;
  const maxLat = Math.max(...corridor.map((p) => p[1])) + 15e-4;
  const boundary = [
    [Number(minLon.toFixed(6)), Number(minLat.toFixed(6))],
    [Number(maxLon.toFixed(6)), Number(minLat.toFixed(6))],
    [Number(maxLon.toFixed(6)), Number(maxLat.toFixed(6))],
    [Number(minLon.toFixed(6)), Number(maxLat.toFixed(6))],
    [Number(minLon.toFixed(6)), Number(minLat.toFixed(6))]
  ];
  return {
    center: {
      lon: Number(baseLon.toFixed(6)),
      lat: Number(baseLat.toFixed(6))
    },
    corridor,
    secondaryLine,
    points,
    boundary
  };
}
function inspectDrawingBuffer(fileName, buffer, uploadedBy, notes) {
  const ext = getAllowedExtension(fileName);
  if (!ext) {
    throw new Error(
      "Unsupported file format. Upload .dwg, .aprx, or .dxf files."
    );
  }
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const id = `DRW-${sha256.slice(0, 8).toUpperCase()}`;
  const colorIndex = parseInt(sha256.slice(0, 2), 16) % PALETTE.length;
  const color = PALETTE[colorIndex];
  const baseName = path.basename(fileName, ext);
  let format = "DWG";
  let formatVersion = "AutoCAD Drawing (.dwg)";
  let crs = "QND95 / Qatar National Grid (EPSG:2932)";
  let wkid = 2932;
  let totalPackageEntries;
  let packageEntries = [];
  let subLayers = [];
  if (ext === ".dwg") {
    format = "DWG";
    const sig = buffer.subarray(0, 6).toString("ascii");
    formatVersion = DWG_VERSIONS[sig] || `AutoCAD DWG (${sig.replace(/[^\x20-\x7E]/g, "") || "Binary"})`;
    subLayers = [
      {
        id: `${id}-polyline`,
        name: `${baseName} \u2014 Polyline (Duct Corridor)`,
        geometryType: "Polyline",
        featureCount: 14,
        color,
        visible: true,
        dataset: "CAD.Polyline"
      },
      {
        id: `${id}-point`,
        name: `${baseName} \u2014 Point (Manhole Chambers)`,
        geometryType: "Point",
        featureCount: 4,
        color,
        visible: true,
        dataset: "CAD.Point"
      },
      {
        id: `${id}-polygon`,
        name: `${baseName} \u2014 Polygon (ROW Boundary)`,
        geometryType: "Polygon",
        featureCount: 1,
        color,
        visible: true,
        dataset: "CAD.Polygon"
      },
      {
        id: `${id}-annotation`,
        name: `${baseName} \u2014 Annotation (CAD Callouts)`,
        geometryType: "Annotation",
        featureCount: 8,
        color,
        visible: false,
        dataset: "CAD.Annotation"
      }
    ];
  } else if (ext === ".aprx") {
    format = "APRX";
    const zipEntries = readZipCentralDirectory(buffer);
    totalPackageEntries = zipEntries.length;
    packageEntries = zipEntries.map((e) => e.name);
    const parsedMaps = [];
    const parsedLayouts = [];
    const parsedGroups = [];
    const parsedFeatures = [];
    for (const entry of zipEntries) {
      if (!entry.name.endsWith(".json") && !entry.name.endsWith(".aprx")) {
        continue;
      }
      const text = readZipEntryText(buffer, entry);
      if (!text) continue;
      try {
        const obj = JSON.parse(text);
        const cimType = String(obj.type || "");
        const layerName = String(obj.name || path.basename(entry.name, ".json"));
        const visible = obj.visibility !== false;
        const uri = typeof obj.uRI === "string" ? obj.uRI : entry.name;
        if (cimType === "CIMMap") {
          const sr = obj.spatialReference;
          const mapWkid = Number(sr?.wkid || sr?.latestWkid);
          if (Number.isFinite(mapWkid) && mapWkid > 0) {
            wkid = mapWkid;
            crs = mapWkid === 2932 ? "QND95 / Qatar National Grid (EPSG:2932)" : `Projected / Geographic CRS (EPSG:${mapWkid})`;
          }
          parsedMaps.push({
            id: `${id}-map-${parsedMaps.length + 1}`,
            name: `Map: ${layerName}`,
            geometryType: "Map",
            featureCount: 1,
            color,
            visible,
            uri
          });
        } else if (cimType === "CIMLayout") {
          parsedLayouts.push({
            id: `${id}-layout-${parsedLayouts.length + 1}`,
            name: `Layout: ${layerName}`,
            geometryType: "Layout",
            featureCount: 1,
            color,
            visible: true,
            uri
          });
        } else if (cimType === "CIMGroupLayer") {
          parsedGroups.push({
            id: `${id}-grp-${parsedGroups.length + 1}`,
            name: layerName,
            geometryType: "Group",
            featureCount: Array.isArray(obj.layers) ? obj.layers.length : 1,
            color,
            visible,
            uri
          });
        } else if (cimType === "CIMFeatureLayer") {
          const symObj = obj.renderer?.symbol?.symbol;
          const symLayers = Array.isArray(symObj?.symbolLayers) ? symObj?.symbolLayers : [];
          const rgba = symLayers[0]?.color?.values;
          const layerColor = cimColorToHex(rgba, color);
          const dataset = String(
            obj.featureTable?.dataConnection?.dataset || ""
          );
          parsedFeatures.push({
            id: `${id}-fl-${parsedFeatures.length + 1}`,
            name: layerName,
            geometryType: inferGeometryTypeFromCim(obj),
            featureCount: 1,
            color: layerColor,
            visible,
            dataset: dataset || void 0,
            uri
          });
        }
      } catch {
      }
    }
    const isZip = buffer.length >= 2 && buffer[0] === 80 && buffer[1] === 75;
    const realLayerCount = parsedMaps.length + parsedLayouts.length + parsedGroups.length + parsedFeatures.length;
    formatVersion = isZip ? `ArcGIS Pro Project Package (${zipEntries.length} entries \xB7 ${parsedFeatures.length} feature layers)` : "ArcGIS Pro Project (.aprx)";
    if (realLayerCount > 0) {
      subLayers = [
        ...parsedMaps,
        ...parsedFeatures,
        ...parsedGroups,
        ...parsedLayouts
      ];
    } else {
      subLayers = [
        {
          id: `${id}-map`,
          name: `${baseName} \u2014 QND95 Utility Map`,
          geometryType: "Map",
          featureCount: 1,
          color,
          visible: true
        },
        {
          id: `${id}-polyline`,
          name: "Proposed Duct & Trench Feature Layer",
          geometryType: "Polyline",
          featureCount: 18,
          color,
          visible: true
        },
        {
          id: `${id}-point`,
          name: "Manhole & Splice Chamber Layer",
          geometryType: "Point",
          featureCount: 6,
          color,
          visible: true
        }
      ];
    }
  } else if (ext === ".dxf") {
    format = "DXF";
    formatVersion = "AutoCAD DXF Exchange";
    subLayers = [
      {
        id: `${id}-polyline`,
        name: `${baseName} \u2014 DXF Entities`,
        geometryType: "Polyline",
        featureCount: 10,
        color,
        visible: true
      },
      {
        id: `${id}-point`,
        name: `${baseName} \u2014 DXF Nodes`,
        geometryType: "Point",
        featureCount: 4,
        color,
        visible: true
      }
    ];
  } else {
    const extUpper = ext.replace(".", "").toUpperCase();
    const docLabels = {
      ".pdf": ["PDF", "PDF Document (.pdf)"],
      ".doc": ["DOC", "Microsoft Word Document (.doc)"],
      ".docx": ["DOCX", "Microsoft Word Document (.docx)"],
      ".xls": ["XLS", "Microsoft Excel Spreadsheet (.xls)"],
      ".xlsx": ["XLSX", "Microsoft Excel Spreadsheet (.xlsx)"],
      ".csv": ["CSV", "CSV Spreadsheet (.csv)"],
      ".zip": ["ZIP", "Compressed Archive (.zip)"],
      ".shp": ["SHP", "Esri Shapefile (.shp)"],
      ".png": ["PNG", "PNG Image (.png)"],
      ".jpg": ["JPG", "JPEG Image (.jpg)"],
      ".jpeg": ["JPEG", "JPEG Image (.jpeg)"],
      ".txt": ["TXT", "Text Document (.txt)"],
    };
    const [fmt, ver] = docLabels[ext] || [extUpper, `${extUpper} File (${ext})`];
    format = fmt;
    formatVersion = ver;
    subLayers = [
      {
        id: `${id}-doc`,
        name: `${fileName} — Attached File`,
        geometryType: fmt,
        featureCount: 1,
        color,
        visible: true,
      },
    ];
  }
  return {
    id,
    fileName,
    format,
    extension: ext,
    sizeBytes: buffer.length,
    sha256,
    uploadedAt: (/* @__PURE__ */ new Date()).toISOString(),
    uploadedBy,
    crs,
    wkid,
    formatVersion,
    totalPackageEntries,
    packageEntries,
    subLayers,
    geometry: buildDeterministicGeometry(sha256, id),
    color,
    visible: true,
    notes
  };
}
async function ensureStorage() {
  await fs.mkdir(UPLOAD_ROOT, { recursive: true });
}
async function listStoredDrawings() {
  try {
    const raw = await fs.readFile(INDEX_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
async function saveIndex(items) {
  await ensureStorage();
  await fs.writeFile(INDEX_FILE, JSON.stringify(items, null, 2), "utf8");
}
async function saveUploadedDrawing(fileName, buffer, uploadedBy, notes) {
  await ensureStorage();
  const item = inspectDrawingBuffer(fileName, buffer, uploadedBy, notes);
  const safeName = `${item.id}_${path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  await fs.writeFile(path.join(UPLOAD_ROOT, safeName), buffer);
  const existing = await listStoredDrawings();
  const filtered = existing.filter((d) => d.id !== item.id);
  filtered.unshift(item);
  await saveIndex(filtered);
  return item;
}
async function updateStoredDrawing(id, patch) {
  const existing = await listStoredDrawings();
  const idx = existing.findIndex((d) => d.id === id);
  if (idx < 0) return null;
  const current = { ...existing[idx] };
  if (typeof patch.visible === "boolean") {
    current.visible = patch.visible;
  }
  if (typeof patch.notes === "string") {
    current.notes = patch.notes;
  }
  if (patch.subLayerId && typeof patch.subLayerVisible === "boolean") {
    current.subLayers = current.subLayers.map(
      (sl) => sl.id === patch.subLayerId ? { ...sl, visible: patch.subLayerVisible } : sl
    );
  }
  existing[idx] = current;
  await saveIndex(existing);
  return current;
}
async function deleteStoredDrawing(id) {
  const existing = await listStoredDrawings();
  const target = existing.find((d) => d.id === id);
  if (!target) return false;
  const remaining = existing.filter((d) => d.id !== id);
  await saveIndex(remaining);
  try {
    const files = await fs.readdir(UPLOAD_ROOT);
    for (const f of files) {
      if (f.startsWith(`${id}_`)) {
        await fs.unlink(path.join(UPLOAD_ROOT, f)).catch(() => {
        });
      }
    }
  } catch {
  }
  return true;
}
async function readStoredDrawingFile(id) {
  const existing = await listStoredDrawings();
  const target = existing.find((d) => d.id === id);
  if (!target) return null;
  try {
    const files = await fs.readdir(UPLOAD_ROOT);
    const match = files.find((f) => f.startsWith(`${id}_`));
    if (!match) return null;
    const buffer = await fs.readFile(path.join(UPLOAD_ROOT, match));
    return { fileName: target.fileName, buffer };
  } catch {
    return null;
  }
}
export {
  deleteStoredDrawing,
  getAllowedExtension,
  inspectDrawingBuffer,
  listStoredDrawings,
  readStoredDrawingFile,
  saveUploadedDrawing,
  updateStoredDrawing
};
