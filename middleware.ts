import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/jwt";

function isPublicPage(pathname: string): boolean {
  if (pathname === "/") return true;
  if (pathname === "/login") return true;
  if (pathname === "/s" || pathname.startsWith("/s/")) return true;
  // /host/[code] y /remote/[code] verifican cookie de anfitrión firmada o cuenta app_users en el servidor
  if (pathname.startsWith("/host/")) return true;
  if (pathname.startsWith("/remote/")) return true;
  return false;
}

function isPublicApi(pathname: string, method: string): boolean {
  if (pathname === "/api/health") return true;
  if (pathname === "/api/auth/login" || pathname === "/api/auth/logout") {
    return true;
  }
  // Creación abierta de sesiones (protegida por rate limit por IP)
  if (pathname === "/api/sessions" && method === "POST") return true;
  // Catálogo (usado por invitados y anfitriones abiertos)
  if (pathname === "/api/songs/search" && method === "GET") return true;
  // Verificación de video
  if (pathname === "/api/queue/verify" && method === "POST") return true;
  // Cola de la sesión (GET/POST públicos; mutaciones de anfitrión verifican cookie firmada o admin en la ruta)
  if (
    /^\/api\/sessions\/[^/]+\/queue$/.test(pathname) &&
    (method === "POST" || method === "GET")
  ) {
    return true;
  }
  if (
    /^\/api\/sessions\/[^/]+\/(queue\/advance|queue\/shuffle|close|remote)$/.test(
      pathname
    ) &&
    method === "POST"
  ) {
    return true;
  }
  if (
    /^\/api\/sessions\/[^/]+\/language$/.test(pathname) &&
    method === "PATCH"
  ) {
    return true;
  }
  if (/^\/api\/sessions\/[^/]+\/qr$/.test(pathname) && method === "GET") {
    return true;
  }
  if (/^\/api\/queue\/[^/]+$/.test(pathname) && method === "PATCH") {
    return true;
  }
  return false;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method;

  // Nunca interceptar archivos estáticos de media/subtítulos/HLS (incluyendo peticiones Range de iOS)
  if (
    /\.(?:mp4|webm|mov|vtt|m3u8|ts|jpg|jpeg|png|svg|gif|webp|ico)$/i.test(
      pathname
    )
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  // Si ya inició sesión en app_users e intenta entrar a /login, ir a /dashboard
  if (pathname === "/login" && session) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Permitir rutas públicas y rutas con verificación de anfitrión propia
  if (isPublicPage(pathname) || isPublicApi(pathname, method)) {
    return NextResponse.next();
  }

  // Rutas protegidas (dashboard, catalog, playlists, admin): exigir cookie JWT de app_users válida
  if (!session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "No autenticado." }, { status: 401 });
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Rutas exclusivas de administración
  if (
    (pathname === "/admin" ||
      pathname.startsWith("/admin/") ||
      pathname.startsWith("/api/admin/")) &&
    session.role !== "admin"
  ) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Acceso restringido a administradores." },
        { status: 403 }
      );
    }
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Protege todas las rutas excepto archivos estáticos internos de Next.js
     * y recursos públicos (imágenes, video, subtítulos VTT, manifest).
     */
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest|mp4|webm|mov|vtt|m3u8|ts)$).*)",
  ],
};
