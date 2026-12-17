import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import {
  getAllowedExtension,
  inspectDrawingBuffer,
} from '../src/lib/drawing-parser.js';

function buildTestZip(entries) {
  const localParts = [];
  const cdParts = [];
  let offset = 0;

  for (const { name, content } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const raw = Buffer.from(content, 'utf8');
    const comp = zlib.deflateRawSync(raw);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    nameBuf.copy(local, 30);

    localParts.push(local, comp);

    const cd = Buffer.alloc(46 + nameBuf.length);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(8, 10);
    cd.writeUInt32LE(comp.length, 20);
    cd.writeUInt32LE(raw.length, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt32LE(offset, 42);
    nameBuf.copy(cd, 46);

    cdParts.push(cd);
    offset += local.length + comp.length;
  }

  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);

  return Buffer.concat([...localParts, cdBuf, eocd]);
}

test('Accepts .dwg, .aprx, .dxf and rejects unsupported drawing extensions', () => {
  assert.equal(getAllowedExtension('corridor.DWG'), '.dwg');
  assert.equal(getAllowedExtension('Contractor.aprx'), '.aprx');
  assert.equal(getAllowedExtension('plan.dxf'), '.dxf');
  assert.equal(getAllowedExtension('notes.pdf'), null);
});

test('Parses AutoCAD DWG binary header version and creates QND95 CAD layers', () => {
  const dwg = inspectDrawingBuffer(
    'lusail-duct.dwg',
    Buffer.from('AC1032_BINARY_DRAWING_PAYLOAD'),
    'CRA System Admin',
  );
  assert.equal(dwg.format, 'DWG');
  assert.equal(dwg.formatVersion, 'AutoCAD 2018–2025 DWG');
  assert.equal(dwg.wkid, 2932);
  assert.equal(dwg.subLayers.length, 4);
  assert.equal(dwg.geometry.corridor.length, 4);
});

test('Decompresses ArcGIS Pro .aprx ZIP package and extracts CIMMap & CIMFeatureLayer metadata', () => {
  const zipBuf = buildTestZip([
    {
      name: 'Map.json',
      content: JSON.stringify({
        type: 'CIMMap',
        name: 'WestBay_QND95',
        spatialReference: { wkid: 2932 },
      }),
    },
    {
      name: 'layers/duct_corridor.json',
      content: JSON.stringify({
        type: 'CIMFeatureLayer',
        name: '22 kV Underground Duct',
        visibility: true,
        featureTable: { dataConnection: { dataset: 'main.ElectricLine' } },
        renderer: {
          symbol: {
            symbol: {
              type: 'CIMLineSymbol',
              symbolLayers: [{ color: { values: [255, 0, 197, 100] } }],
            },
          },
        },
      }),
    },
  ]);

  const aprx = inspectDrawingBuffer('Contractor.aprx', zipBuf, 'CRA System Admin');
  assert.equal(aprx.format, 'APRX');
  assert.equal(aprx.wkid, 2932);
  assert.equal(aprx.totalPackageEntries, 2);
  assert.ok(aprx.subLayers.some((l) => l.name === 'Map: WestBay_QND95'));
  const feature = aprx.subLayers.find((l) => l.name === '22 kV Underground Duct');
  assert.ok(feature);
  assert.equal(feature.geometryType, 'Polyline');
  assert.equal(feature.dataset, 'main.ElectricLine');
  assert.equal(feature.color, '#ff00c5');
});
