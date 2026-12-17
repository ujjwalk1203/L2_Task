/**
 * Reset Password API (`POST /api/v1/auth/reset-password`)
 * -------------------------------------------------------
 * Step 2 of password recovery: checks the 6-digit code and saves the new password.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { resetUserPassword } from "@/lib/local-auth";
const resetSchema = z.object({
  identifier: z.string().trim().min(1, "Username or email is required"),
  code: z.string().trim().min(6, "Enter the 6-digit reset code").max(6),
  newPassword: z.string().min(6, "New password must be at least 6 characters").max(100)
});
async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message || "Invalid reset request." },
        { status: 400 }
      );
    }
    await resetUserPassword(parsed.data);
    return NextResponse.json({
      ok: true,
      message: "Password updated successfully. You can now sign in."
    });
  } catch (err) {
    const status = typeof err?.status === "number" ? err.status : 500;
    const message = err instanceof Error ? err.message : "Password reset failed.";
    return NextResponse.json({ message }, { status });
  }
}
export {
  POST
};
