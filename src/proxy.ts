import { NextResponse, type NextRequest } from "next/server";

// Revisión rápida: sin cookie de sesión no se entra a /admin, /pos ni /perfil.
// La validación real (sesión vigente y rol) está en cada página y Server Action (src/lib/auth.ts).
export function proxy(request: NextRequest) {
  if (!request.cookies.has("ludymar-sesion")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
}

export const config = {
  matcher: ["/admin/:path*", "/pos/:path*", "/perfil"],
};
