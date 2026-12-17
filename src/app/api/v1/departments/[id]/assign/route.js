/**
 * Department Employee Assignment API (`/api/v1/departments/[id]/assign`)
 * ----------------------------------------------------------------------
 * - POST: Takes an array of `employeeIds` and assigns all of them to this department.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedLocalUser } from "@/lib/local-auth";
import { assignEmployeesToDepartment } from "@/lib/department-store";
const assignSchema = z.object({
  employeeIds: z.array(z.string().trim().min(1)).min(1, "Select at least one employee")
});
async function POST(req, context) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json(
      { message: "Authentication required." },
      { status: 401 }
    );
  }
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = assignSchema.safeParse(body);
  if (!parsed.success) {
    const firstErr = parsed.error.issues[0]?.message || "Select at least one employee.";
    return NextResponse.json({ message: firstErr }, { status: 400 });
  }
  const updated = await assignEmployeesToDepartment(
    decodeURIComponent(id),
    parsed.data.employeeIds
  );
  if (!updated) {
    return NextResponse.json(
      { message: "Department not found." },
      { status: 404 }
    );
  }
  return NextResponse.json(updated);
}
export {
  POST
};
