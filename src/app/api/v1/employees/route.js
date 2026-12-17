/**
 * Employees Collection API (`/api/v1/employees`)
 * ----------------------------------------------
 * - GET: Lists all employee records.
 * - POST: Validates input with Zod and creates a new employee record.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedLocalUser } from "@/lib/local-auth";
import { createEmployee, listEmployees } from "@/lib/employee-store";
const createEmployeeSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().min(4, "Phone number is required").max(32),
  department: z.string().trim().min(1, "Department is required").max(100),
  jobTitle: z.string().trim().min(1, "Job title is required").max(120),
  status: z.enum(["Active", "On Leave", "Inactive"]).optional(),
  joinDate: z.string().trim().optional(),
  location: z.string().trim().max(120).optional()
});
async function GET(req) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }
  const items = await listEmployees();
  return NextResponse.json(items);
}
async function POST(req) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const parsed = createEmployeeSchema.safeParse(body);
  if (!parsed.success) {
    const firstErr = parsed.error.issues[0]?.message || "Invalid employee data.";
    return NextResponse.json({ message: firstErr }, { status: 400 });
  }
  const created = await createEmployee(parsed.data);
  return NextResponse.json(created, { status: 201 });
}
export {
  GET,
  POST
};
