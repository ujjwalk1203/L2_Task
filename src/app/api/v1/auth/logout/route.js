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
