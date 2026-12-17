/**
 * Login API (`POST /api/v1/auth/login`)
 * -------------------------------------
 * Checks the user's username/email and password.
 * If valid, returns the user profile + access token and sets an HttpOnly session cookie.
 */
import { NextResponse } from "next/server";
import {
  attachSessionCookie,
  createLocalToken,
  findLocalUser
} from "@/lib/local-auth";
async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const identifier = String(body.username || body.email || "").trim();
    const password = String(body.password || "");
    const rememberMe = Boolean(body.rememberMe);
    if (!identifier || !password) {
      return NextResponse.json(
        { message: "Username/email and password are required." },
        { status: 400 }
      );
    }
    const user = await findLocalUser(identifier, password);
    if (!user) {
      return NextResponse.json(
        { message: "Invalid username/email or password." },
        { status: 401 }
      );
    }
    const accessToken = createLocalToken(user, rememberMe ? 14 * 24 * 3600 : 7 * 24 * 3600);
    const res = NextResponse.json({ user, accessToken });
    attachSessionCookie(res, accessToken, rememberMe);
    return res;
  } catch {
    return NextResponse.json(
      { message: "Unable to process sign-in request." },
      { status: 500 }
    );
  }
}
export {
  POST
};
