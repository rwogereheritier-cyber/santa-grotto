import { NextResponse, type NextRequest } from "next/server";

// Fast redirects only. The real approval check happens in the API.
// (Next.js 16 renamed middleware.ts to proxy.ts; same job.)
export function proxy(req: NextRequest) {
  if (!req.cookies.has("grotto_device")) {
    const url = req.nextUrl.clone();
    url.pathname = "/pair";
    url.search = `?as=${req.nextUrl.pathname === "/entry" ? "entry" : "display"}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/entry", "/display"],
};
