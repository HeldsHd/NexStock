import { NextRequest, NextResponse } from "next/server";

const apiUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"
).replace(/\/$/, "");

export async function proxy(request: NextRequest) {
  const cookie = request.headers.get("cookie");

  if (!cookie) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  try {
    const response = await fetch(`${apiUrl}/me`, {
      headers: { cookie },
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  } catch {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/home/:path*",
    "/Stock/:path*",
    "/movement/:path*",
    "/replacement/:path*",
    "/systemConfig/:path*",
  ],
};
