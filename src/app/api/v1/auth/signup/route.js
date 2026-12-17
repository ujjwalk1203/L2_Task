/**
 * Signup API (`POST /api/v1/auth/signup`)
 * ---------------------------------------
 * Validates registration fields with Zod, creates a new portal user account,
 * signs a session token, and sets the HttpOnly session cookie.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  attachSessionCookie,
  createLocalToken,
  registerLocalUser
} from "@/lib/local-auth";
const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  username: z.string().trim().min(3, "Username must be at least 3 characters").max(40).regex(/^[a-zA-Z0-9._-]+$/, "Username can only contain letters, numbers, dots, _ or -"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  organizationName: z.string().trim().max(120).optional()
});
async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "Invalid signup details.";
      return NextResponse.json({ message: msg }, { status: 400 });
    }
    const user = await registerLocalUser(parsed.data);
    const accessToken = createLocalToken(user);
    const res = NextResponse.json({ user, accessToken }, { status: 201 });
    attachSessionCookie(res, accessToken, false);
    return res;
  } catch (err) {
    const status = typeof err?.status === "number" ? err.status : 500;
    const message = err instanceof Error ? err.message : "Signup failed.";
    return NextResponse.json({ message }, { status });
  }
}
export {
  POST
};
