import { NextResponse } from "next/server";
import { getAuthenticatedLocalUser } from "@/lib/local-auth";
async function GET(req) {
  const user = await getAuthenticatedLocalUser(req);
  if (!user) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }
  return NextResponse.json({ user });
}
export {
  GET
};
