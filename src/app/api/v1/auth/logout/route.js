/**
 * Logout API (`POST /api/v1/auth/logout`)
 * ---------------------------------------
 * Clears the HttpOnly session cookie so the user is signed out.
 */
import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/local-auth";
async function POST() {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
export {
  POST
};
