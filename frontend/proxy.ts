import { NextRequest, NextResponse } from "next/server";

const apiUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"
).replace(/\/$/, "");

export async function proxy(request: NextRequest) {
  const cookie = request.headers.get("cookie");
  const isLoginPage = request.nextUrl.pathname === "/";

  if (!isLoginPage && !cookie) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (!cookie) {
    return NextResponse.next();
  }

  try {
    const response = await fetch(`${apiUrl}/me`, {
      headers: { cookie },
      cache: "no-store",
    });

    if (isLoginPage && response.ok) {
      return NextResponse.redirect(new URL("/home", request.url));
    }

    if (!isLoginPage && !response.ok) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  } catch {
    if (!isLoginPage) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/home/:path*",
    "/Stock/:path*",
    "/movement/:path*",
    "/replacement/:path*",
    "/systemConfig/:path*",
  ],
};
