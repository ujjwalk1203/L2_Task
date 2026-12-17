/**
 * Departments Collection API (`/api/v1/departments`)
 * --------------------------------------------------
 * - GET: Returns all departments with live employee counts and member previews.
 * - POST: Validates input with Zod and creates a new department.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedLocalUser } from "@/lib/local-auth";
import {
  createDepartment,
  listDepartmentsWithCounts
} from "@/lib/department-store";
const createDepartmentSchema = z.object({
  name: z.string().trim().min(2, "Department name is required").max(100),
  code: z.string().trim().min(2, "Department code must be 2\u201312 characters").max(12),
  description: z.string().trim().max(400).optional(),
  headName: z.string().trim().max(120).optional(),
  location: z.string().trim().max(120).optional()
});
async function GET(req) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json(
      { message: "Authentication required." },
      { status: 401 }
    );
  }
  const items = await listDepartmentsWithCounts();
  return NextResponse.json(items);
}
async function POST(req) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json(
      { message: "Authentication required." },
      { status: 401 }
    );
  }
  const body = await req.json().catch(() => ({}));
  const parsed = createDepartmentSchema.safeParse(body);
  if (!parsed.success) {
    const firstErr = parsed.error.issues[0]?.message || "Invalid department data.";
    return NextResponse.json({ message: firstErr }, { status: 400 });
  }
  try {
    const created = await createDepartment(parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        message: err instanceof Error ? err.message : "Could not create department."
      },
      { status: 409 }
    );
  }
}
export {
  GET,
  POST
};
