import "server-only";

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { PublicAppUser } from "@/lib/database.types";
import { getCurrentUser, isAdminRole } from "@/lib/auth/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { isPublicSessionOwner } from "@/lib/dbCompat";

export const HOST_SESSIONS_COOKIE_NAME = "karaoke_host_sessions";
const HOST_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 horas (> 12h de vida de sesión)
const MAX_STORED_HOST_CODES = 10;

function getHostSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error(
      "AUTH_SECRET no está configurada o es demasiado corta (mínimo 16 caracteres)."
    );
  }
  return new TextEncoder().encode(`host-cookie:${secret}`);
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

async function signHostSessionCodes(codes: string[]): Promise<string> {
  return new SignJWT({ codes })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${HOST_COOKIE_MAX_AGE_SECONDS}s`)
    .sign(getHostSecretKey());
}

async function verifyHostSessionCodes(token: string): Promise<string[]> {
  if (!token) return [];
  try {
    const { payload } = await jwtVerify(token, getHostSecretKey(), {
      algorithms: ["HS256"],
    });
    const raw = payload.codes;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((item): item is string => typeof item === "string" && item.length > 0)
      .map((code) => code.trim().toLowerCase())
      .slice(0, MAX_STORED_HOST_CODES);
  } catch {
    return [];
  }
}

export async function getHostSessionCodesFromCookies(
  request?: Request
): Promise<string[]> {
  let token: string | undefined;
  try {
    const cookieStore = await cookies();
    token = cookieStore.get(HOST_SESSIONS_COOKIE_NAME)?.value;
  } catch {
    // Fallback al header Cookie directo
  }
  if (!token) {
    token =
      extractCookieFromRequest(request, HOST_SESSIONS_COOKIE_NAME) ?? undefined;
  }
  if (!token) return [];
  return verifyHostSessionCodes(token);
}

/**
 * Registra el código de sesión recién creada en la cookie httpOnly firmada del navegador
 * anfitrión para que pueda controlar /host/[code] sin iniciar sesión.
 */
export async function attachHostSessionCodeCookie(
  response: NextResponse,
  sessionCode: string
): Promise<void> {
  const normalized = sessionCode.trim().toLowerCase();
  const existing = await getHostSessionCodesFromCookies();
  const nextCodes = [
    normalized,
    ...existing.filter((code) => code !== normalized),
  ].slice(0, MAX_STORED_HOST_CODES);

  const token = await signHostSessionCodes(nextCodes);
  response.cookies.set(HOST_SESSIONS_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: HOST_COOKIE_MAX_AGE_SECONDS,
  });
}

export type HostAuthorizationResult =
  | {
      authorized: true;
      actor: "admin" | "owner" | "public-host";
      user: PublicAppUser | null;
    }
  | {
      authorized: false;
      actor: null;
      user: PublicAppUser | null;
    };

/**
 * Verifica si quien llama puede controlar la sesión como anfitrión:
 * - Admin autenticado en app_users -> acceso total e incondicional a cualquier sesión
 * - Usuario dueño de la sesión (session.owner_id === user.id) -> autorizado
 * - Sesión pública (owner_id NULL o dueño técnico público) y cookie firmada contiene session.code -> autorizado
 */
export async function authorizeSessionHost(
  session: {
    code: string;
    owner_id: string | null;
  },
  request?: Request
): Promise<HostAuthorizationResult> {
  const user = await getCurrentUser(request);

  // Admin puede cerrar y administrar cualquier sesión (pública, sin dueño o de otro host)
  if (user && isAdminRole(user.role)) {
    return { authorized: true, actor: "admin", user };
  }

  if (user && session.owner_id && session.owner_id === user.id) {
    return { authorized: true, actor: "owner", user };
  }

  const hostCodes = await getHostSessionCodesFromCookies(request);
  const normalizedCode = session.code.trim().toLowerCase();
  if (hostCodes.includes(normalizedCode)) {
    const supabase = getSupabaseServerClient();
    const isPublic = await isPublicSessionOwner(supabase, session.owner_id);
    if (isPublic) {
      return { authorized: true, actor: "public-host", user };
    }
  }

  return { authorized: false, actor: null, user };
}
