/**
 * Refresh Session API (`POST /api/v1/auth/refresh`)
 * ------------------------------------------------
 * Reads the current session cookie, issues a fresh access token,
 * and extends the session cookie lifetime.
 */
import { NextResponse } from "next/server";
import {
  attachSessionCookie,
  createLocalToken,
  getAuthenticatedLocalUser
} from "@/lib/local-auth";
async function POST(req) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Session expired." }, { status: 401 });
  }
  const accessToken = createLocalToken(user);
  const res = NextResponse.json({ user, accessToken });
  attachSessionCookie(res, accessToken);
  return res;
}
export {
  POST
};
