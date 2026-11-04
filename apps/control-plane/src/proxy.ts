import { NextResponse, type NextRequest } from "next/server";
import { isAuthorized, unauthorizedResponse } from "@/lib/access";

/**
 * Shared-password gate for every page and server action.
 * Excluded: the collector API (/api/v1, bearer-token auth), the health check, and static build assets.
 */
export function proxy(request: NextRequest) {
  if (isAuthorized(request.headers.get("authorization"))) return NextResponse.next();
  return unauthorizedResponse();
}

export const config = {
  matcher: ["/((?!api/v1/|api/health|_next/static|_next/image|favicon.ico).*)"],
};
