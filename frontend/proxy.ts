import { NextRequest, NextResponse } from "next/server";

const apiUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"
).replace(/\/$/, "");

export async function proxy(request: NextRequest) {
  const cookie = request.headers.get("cookie");
  const publicAuthPage =
    request.nextUrl.pathname === "/" ||
    request.nextUrl.pathname === "/cadastro" ||
    request.nextUrl.pathname === "/redefinir-senha";

  if (!publicAuthPage && !cookie) {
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

    if (!publicAuthPage && !response.ok) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    if (!publicAuthPage && request.nextUrl.pathname !== "/systemConfig") {
      const result: unknown = await response.json().catch(() => null);
      if (
        result &&
        typeof result === "object" &&
        "usuario" in result &&
        result.usuario &&
        typeof result.usuario === "object" &&
        "senhaRedefinicaoObrigatoria" in result.usuario &&
        result.usuario.senhaRedefinicaoObrigatoria === true
      ) {
        return NextResponse.redirect(new URL("/systemConfig#password-settings", request.url));
      }
    }
  } catch {
    if (!publicAuthPage) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/cadastro",
    "/redefinir-senha",
    "/home/:path*",
    "/Stock/:path*",
    "/movement/:path*",
    "/replacement/:path*",
    "/systemConfig/:path*",
  ],
};
