/**
 * Drawings Collection API (`/api/v1/drawings`)
 * --------------------------------------------
 * - GET: Lists all uploaded CAD/GIS drawings and their extracted layers.
 * - POST: Accepts a `.dwg`, `.aprx`, or `.dxf` file upload (up to 100 MB),
 *         parses its metadata/layers, and saves it on disk.
 */
import { NextResponse } from "next/server";
import { getAuthenticatedLocalUser } from "@/lib/local-auth";
import {
  getAllowedExtension,
  listStoredDrawings,
  saveUploadedDrawing
} from "@/lib/drawing-parser";
const MAX_DRAWING_BYTES = 100 * 1024 * 1024;
async function GET(req) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }
  const items = await listStoredDrawings();
  return NextResponse.json(items);
}
async function POST(req) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const notesRaw = formData.get("notes");
    const notes = typeof notesRaw === "string" ? notesRaw.trim() : void 0;
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { message: "Please attach a .dwg, .aprx, or .dxf drawing file." },
        { status: 400 }
      );
    }
    if (!getAllowedExtension(file.name)) {
      return NextResponse.json(
        {
          message: `Unsupported file "${file.name}". Only AutoCAD (.dwg, .dxf) and ArcGIS Pro (.aprx) files are accepted.`
        },
        { status: 400 }
      );
    }
    if (file.size === 0) {
      return NextResponse.json(
        { message: "Uploaded file is empty." },
        { status: 400 }
      );
    }
    if (file.size > MAX_DRAWING_BYTES) {
      return NextResponse.json(
        { message: "File exceeds the 100 MB upload limit." },
        { status: 413 }
      );
    }
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const saved = await saveUploadedDrawing(
      file.name,
      buffer,
      user.displayName || user.email,
      notes
    );
    return NextResponse.json(saved, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to process drawing upload.";
    return NextResponse.json({ message }, { status: 400 });
  }
}
export {
  GET,
  POST
};
