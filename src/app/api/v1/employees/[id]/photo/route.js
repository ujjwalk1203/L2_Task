/**
 * Employee Photo API (`/api/v1/employees/[id]/photo`)
 * ---------------------------------------------------
 * - GET: Serves the employee's profile image file.
 * - POST: Uploads and saves a new profile photo (.png, .jpg, .jpeg, .webp, max 5 MB).
 */
import { NextResponse } from "next/server";
import { getAuthenticatedLocalUser } from "@/lib/local-auth";
import {
  getAllowedPhotoExt,
  readEmployeePhoto,
  saveEmployeePhoto
} from "@/lib/employee-store";
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
async function GET(req, context) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }
  const { id } = await context.params;
  const photo = await readEmployeePhoto(decodeURIComponent(id));
  if (!photo) {
    return NextResponse.json({ message: "Photo not found." }, { status: 404 });
  }
  return new NextResponse(new Uint8Array(photo.buffer), {
    status: 200,
    headers: {
      "Content-Type": photo.contentType,
      "Cache-Control": "no-store"
    }
  });
}
async function POST(req, context) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }
  const { id } = await context.params;
  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json(
      { message: "Please select an image file (.png, .jpg, .jpeg, .webp)." },
      { status: 400 }
    );
  }
  if (!getAllowedPhotoExt(file.name)) {
    return NextResponse.json(
      { message: "Unsupported image format. Use PNG, JPG, JPEG, or WEBP." },
      { status: 400 }
    );
  }
  if (file.size === 0 || file.size > MAX_PHOTO_BYTES) {
    return NextResponse.json(
      { message: "Profile picture must be between 1 byte and 5 MB." },
      { status: 400 }
    );
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const updated = await saveEmployeePhoto(decodeURIComponent(id), file.name, buffer);
  if (!updated) {
    return NextResponse.json({ message: "Employee not found." }, { status: 404 });
  }
  return NextResponse.json(updated);
}
export {
  GET,
  POST
};
