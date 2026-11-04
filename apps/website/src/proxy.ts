import { NextResponse, type NextRequest } from "next/server";
import { adminAuthorized, adminChallenge } from "@/lib/admin-auth";

/** Only the internal lead list is protected; every marketing page is public. */
export function proxy(request: NextRequest) {
  if (adminAuthorized(request.headers.get("authorization"))) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "no-store");
    return res;
  }
  return adminChallenge();
}

export const config = {
  matcher: ["/leads", "/leads/:path*"],
};
