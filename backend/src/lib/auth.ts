import type { NextFunction, Request, Response } from "express";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";
import { prisma } from "./prisma";
import { env } from "../config/env";

export const SESSION_COOKIE_NAME = "aicp_session";

function getJwtSecret(): Uint8Array {
  return new TextEncoder().encode(env.jwtSecret);
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: Role;
}

export interface AuthenticatedRequest extends Request {
  session?: SessionPayload;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(
  plain: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId === "string" &&
      typeof payload.email === "string" &&
      typeof payload.name === "string" &&
      typeof payload.role === "string"
    ) {
      return {
        userId: payload.userId,
        email: payload.email,
        name: payload.name,
        role: payload.role as Role,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function extractTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.length > 0) {
    return cookieToken;
  }
  return null;
}

export async function resolveSession(
  req: Request
): Promise<SessionPayload | null> {
  const token = extractTokenFromRequest(req);
  if (!token) return null;
  const parsed = await verifySessionToken(token);
  if (!parsed) return null;

  const user = await prisma.user.findUnique({
    where: { id: parsed.userId },
    select: { id: true, email: true, name: true, role: true },
  });
  if (!user) return null;

  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export async function setSessionCookie(
  res: Response,
  payload: SessionPayload
): Promise<string> {
  const token = await signSessionToken(payload);
  // If a custom parent domain is configured (e.g. .yourdomain.com), SameSite=Lax works first-party.
  // Across distinct vercel.app <-> onrender.com origins, SameSite=None + Secure is required for cookies,
  // and token is also returned for Authorization: Bearer fallback when third-party cookies are blocked.
  const sameSite: "lax" | "none" =
    env.isProd && !env.cookieDomain ? "none" : "lax";

  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite,
    secure: env.isProd,
    domain: env.cookieDomain,
    path: "/",
    maxAge: 60 * 60 * 24 * 7 * 1000,
  });

  return token;
}

export function clearSessionCookie(res: Response): void {
  const sameSite: "lax" | "none" =
    env.isProd && !env.cookieDomain ? "none" : "lax";
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite,
    secure: env.isProd,
    domain: env.cookieDomain,
    path: "/",
  });
}

export function requireAuth(allowedRoles?: Role[]) {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) => {
    const session = await resolveSession(req);
    if (!session) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    if (allowedRoles && !allowedRoles.includes(session.role)) {
      res
        .status(403)
        .json({ error: "Forbidden: insufficient role permissions" });
      return;
    }
    req.session = session;
    next();
  };
}

export function getDashboardPathForRole(role: Role): string {
  switch (role) {
    case "STUDENT":
      return "/student";
    case "EMPLOYER":
      return "/employer";
    case "FACULTY":
      return "/faculty";
    case "INSTITUTION":
      return "/institution";
  }
}
