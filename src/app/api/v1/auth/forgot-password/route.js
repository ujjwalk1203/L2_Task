/**
 * Forgot Password API (`POST /api/v1/auth/forgot-password`)
 * ---------------------------------------------------------
 * Step 1 of password recovery: generates a 6-digit reset code for non-admin users.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { requestUserPasswordReset } from "@/lib/local-auth";
const forgotSchema = z.object({
  identifier: z.string().trim().min(1, "Username or email is required")
});
async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message || "Username or email is required." },
        { status: 400 }
      );
    }
    const result = await requestUserPasswordReset(parsed.data.identifier);
    return NextResponse.json({
      ok: true,
      message: "Password reset code generated for your user account.",
      username: result.username,
      resetCode: result.resetCode
    });
  } catch (err) {
    const status = typeof err?.status === "number" ? err.status : 500;
    const message = err instanceof Error ? err.message : "Unable to process reset request.";
    return NextResponse.json({ message }, { status });
  }
}
export {
  POST
};
