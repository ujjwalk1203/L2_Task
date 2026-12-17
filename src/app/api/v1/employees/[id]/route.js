/**
 * Single Employee API (`/api/v1/employees/[id]`)
 * ----------------------------------------------
 * - GET: Fetch one employee record by ID.
 * - PATCH: Update employee details (name, email, phone, department, job title, status, etc.).
 * - DELETE: Delete the employee record and any stored profile photo.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedLocalUser } from "@/lib/local-auth";
import {
  deleteEmployee,
  getEmployeeById,
  updateEmployee
} from "@/lib/employee-store";
const updateEmployeeSchema = z.object({
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().min(4).max(32).optional(),
  department: z.string().trim().min(1).max(100).optional(),
  jobTitle: z.string().trim().min(1).max(120).optional(),
  status: z.enum(["Active", "On Leave", "Inactive"]).optional(),
  joinDate: z.string().trim().optional(),
  location: z.string().trim().max(120).optional()
});
async function GET(req, context) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }
  const { id } = await context.params;
  const item = await getEmployeeById(decodeURIComponent(id));
  if (!item) {
    return NextResponse.json({ message: "Employee not found." }, { status: 404 });
  }
  return NextResponse.json(item);
}
async function PATCH(req, context) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = updateEmployeeSchema.safeParse(body);
  if (!parsed.success) {
    const firstErr = parsed.error.issues[0]?.message || "Invalid employee update.";
    return NextResponse.json({ message: firstErr }, { status: 400 });
  }
  const updated = await updateEmployee(decodeURIComponent(id), parsed.data);
  if (!updated) {
    return NextResponse.json({ message: "Employee not found." }, { status: 404 });
  }
  return NextResponse.json(updated);
}
async function DELETE(req, context) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }
  const { id } = await context.params;
  const ok = await deleteEmployee(decodeURIComponent(id));
  if (!ok) {
    return NextResponse.json({ message: "Employee not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
export {
  DELETE,
  GET,
  PATCH
};
