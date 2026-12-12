import "server-only";

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { PublicAppUser } from "@/lib/database.types";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
  type SessionTokenPayload,
} from "@/lib/auth/jwt";

export function attachSessionCookie(
  response: NextResponse,
  token: string,
  maxAgeSeconds = SESSION_MAX_AGE_SECONDS
) {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function createSessionTokenForUser(
  user: Pick<PublicAppUser, "id" | "username" | "role">,
  maxAgeSeconds = SESSION_MAX_AGE_SECONDS
): Promise<string> {
  return signSessionToken(
    {
      userId: user.id,
      username: user.username,
      role: user.role,
    },
    maxAgeSeconds
  );
}

function extractCookieFromRequest(
  request: Request | undefined,
  cookieName: string
): string | null {
  if (!request) return null;
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    if (name === cookieName) {
      const rawVal = part.slice(idx + 1).trim();
      try {
        return decodeURIComponent(rawVal);
      } catch {
        return rawVal;
      }
    }
  }
  return null;
}

export function isAdminRole(role: string | null | undefined): boolean {
  return typeof role === "string" && role.trim().toLowerCase() === "admin";
}

export async function getSessionPayload(
  request?: Request
): Promise<SessionTokenPayload | null> {
  let token: string | undefined;
  try {
    const cookieStore = await cookies();
    token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  } catch {
    // Fallback al header Cookie directo
  }
  if (!token) {
    token = extractCookieFromRequest(request, SESSION_COOKIE_NAME) ?? undefined;
  }
  if (!token) return null;
  return verifySessionToken(token);
}

/**
 * Obtiene el usuario actual verificando tanto la firma del JWT como su estado
 * vigente en `app_users` (`is_active = true`). Si fue eliminado o desactivado,
 * devuelve null inmediatamente.
 */
export async function getCurrentUser(
  request?: Request
): Promise<PublicAppUser | null> {
  const payload = await getSessionPayload(request);
  if (!payload) return null;

  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("app_users")
      .select("id, username, display_name, role, is_active, created_at")
      .eq("id", payload.userId)
      .maybeSingle();

    if (error || !data || !data.is_active) {
      return null;
    }

    return data as PublicAppUser;
  } catch {
    return null;
  }
}

export async function requireCurrentUser(
  request?: Request
): Promise<
  { user: PublicAppUser; response?: never } | { user?: never; response: NextResponse }
> {
  const user = await getCurrentUser(request);
  if (!user) {
    return {
      response: NextResponse.json(
        { error: "No autenticado." },
        { status: 401 }
      ),
    };
  }
  return { user };
}

export async function requireAdminUser(
  request?: Request
): Promise<
  { user: PublicAppUser; response?: never } | { user?: never; response: NextResponse }
> {
  const result = await requireCurrentUser(request);
  if (result.response) return result;

  if (!isAdminRole(result.user.role)) {
    return {
      response: NextResponse.json(
        { error: "Acceso restringido a administradores." },
        { status: 403 }
      ),
    };
  }

  return result;
}
