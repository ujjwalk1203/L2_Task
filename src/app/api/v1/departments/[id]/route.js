/**
 * Single Department API (`/api/v1/departments/[id]`)
 * --------------------------------------------------
 * - GET: Fetch one department and its assigned employees.
 * - PATCH: Edit department details (name, code, head, location, description).
 * - DELETE: Remove the department and mark its employees as "Unassigned".
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedLocalUser } from "@/lib/local-auth";
import {
  deleteDepartment,
  getDepartmentById,
  updateDepartment
} from "@/lib/department-store";
const updateDepartmentSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  code: z.string().trim().min(2).max(12).optional(),
  description: z.string().trim().max(400).optional(),
  headName: z.string().trim().max(120).optional(),
  location: z.string().trim().max(120).optional()
});
async function GET(req, context) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json(
      { message: "Authentication required." },
      { status: 401 }
    );
  }
  const { id } = await context.params;
  const item = await getDepartmentById(decodeURIComponent(id));
  if (!item) {
    return NextResponse.json(
      { message: "Department not found." },
      { status: 404 }
    );
  }
  return NextResponse.json(item);
}
async function PATCH(req, context) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json(
      { message: "Authentication required." },
      { status: 401 }
    );
  }
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = updateDepartmentSchema.safeParse(body);
  if (!parsed.success) {
    const firstErr = parsed.error.issues[0]?.message || "Invalid department update.";
    return NextResponse.json({ message: firstErr }, { status: 400 });
  }
  try {
    const updated = await updateDepartment(decodeURIComponent(id), parsed.data);
    if (!updated) {
      return NextResponse.json(
        { message: "Department not found." },
        { status: 404 }
      );
    }
    return NextResponse.json(updated);
  } catch (err) {
    return NextResponse.json(
      {
        message: err instanceof Error ? err.message : "Could not update department."
      },
      { status: 409 }
    );
  }
}
async function DELETE(req, context) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json(
      { message: "Authentication required." },
      { status: 401 }
    );
  }
  const { id } = await context.params;
  const ok = await deleteDepartment(decodeURIComponent(id));
  if (!ok) {
    return NextResponse.json(
      { message: "Department not found." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true });
}
export {
  DELETE,
  GET,
  PATCH
};
