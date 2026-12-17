/**
 * Single Drawing API (`/api/v1/drawings/[id]`)
 * --------------------------------------------
 * - GET: Downloads the original uploaded drawing file.
 * - PATCH: Toggles visibility of the drawing or one of its sub-layers.
 * - DELETE: Deletes the drawing file and metadata.
 */
import { NextResponse } from "next/server";
import { getAuthenticatedLocalUser } from "@/lib/local-auth";
import {
  deleteStoredDrawing,
  readStoredDrawingFile,
  updateStoredDrawing
} from "@/lib/drawing-parser";
async function GET(req, context) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }
  const { id } = await context.params;
  const file = await readStoredDrawingFile(decodeURIComponent(id));
  if (!file) {
    return NextResponse.json({ message: "Drawing not found." }, { status: 404 });
  }
  return new NextResponse(new Uint8Array(file.buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${file.fileName.replace(/"/g, "")}"`
    }
  });
}
async function PATCH(req, context) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const updated = await updateStoredDrawing(decodeURIComponent(id), body);
  if (!updated) {
    return NextResponse.json({ message: "Drawing not found." }, { status: 404 });
  }
  return NextResponse.json(updated);
}
async function DELETE(req, context) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }
  const { id } = await context.params;
  const deleted = await deleteStoredDrawing(decodeURIComponent(id));
  if (!deleted) {
    return NextResponse.json({ message: "Drawing not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
export {
  DELETE,
  GET,
  PATCH
};
