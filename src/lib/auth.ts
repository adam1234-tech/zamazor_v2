import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { AuthError, ForbiddenError } from "@/lib/errors";
import { CSRF_COOKIE_NAME } from "@/lib/csrf";

export const SESSION_COOKIE_NAME = "zamazor_session";

export interface AuthenticatedSession {
  sessionId: string;
  csrfToken: string;
  expiresAt: Date;
  user: {
    id: string;
    email: string;
    fullName: string;
    phoneNormalized: string | null;
    role: Role;
  };
}

export function hashSessionToken(rawToken: string): string {
  return createHash("sha256").update(rawToken, "utf8").digest("hex");
}

function getCookieOptions(expiresAt: Date, httpOnly: boolean) {
  return {
    httpOnly,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}

export async function createSession(params: {
  userId: string;
  userAgent?: string | null;
  ipAddress?: string | null;
}): Promise<{
  sessionId: string;
  rawToken: string;
  csrfToken: string;
  expiresAt: Date;
}> {
  const env = getServerEnv();
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(rawToken);
  const csrfToken = randomBytes(24).toString("base64url");
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);

  const session = await prisma.session.create({
    data: {
      tokenHash,
      userId: params.userId,
      csrfToken,
      userAgent: params.userAgent?.slice(0, 255) ?? null,
      ipAddress: params.ipAddress?.slice(0, 64) ?? null,
      expiresAt,
    },
    select: { id: true },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, getCookieOptions(expiresAt, true));
  // Readable companion CSRF token cookie (never authenticates on its own; matched against DB session).
  cookieStore.set(CSRF_COOKIE_NAME, csrfToken, getCookieOptions(expiresAt, false));

  return {
    sessionId: session.id,
    rawToken,
    csrfToken,
    expiresAt,
  };
}

export async function getSession(): Promise<AuthenticatedSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken || rawToken.length < 20) {
    return null;
  }

  const tokenHash = hashSessionToken(rawToken);
  const now = new Date();

  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
          phoneNormalized: true,
          role: true,
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  if (session.expiresAt <= now) {
    await prisma.session.delete({ where: { id: session.id } }).catch((err: unknown) => {
      console.error("[Zamazor Session Cleanup]", err);
    });
    return null;
  }

  return {
    sessionId: session.id,
    csrfToken: session.csrfToken,
    expiresAt: session.expiresAt,
    user: session.user,
  };
}

export async function requireUser(): Promise<AuthenticatedSession> {
  const session = await getSession();
  if (!session) {
    throw new AuthError("Please sign in to continue.");
  }
  return session;
}

export async function requireAdmin(): Promise<AuthenticatedSession> {
  const session = await getSession();
  if (!session) {
    throw new AuthError("Administrator authentication required.");
  }
  if (session.user.role !== Role.ADMIN) {
    throw new ForbiddenError("Administrator privileges required.");
  }
  return session;
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (rawToken) {
    const tokenHash = hashSessionToken(rawToken);
    await prisma.session.deleteMany({ where: { tokenHash } });
  }

  const expired = new Date(0);
  cookieStore.set(SESSION_COOKIE_NAME, "", getCookieOptions(expired, true));
  cookieStore.set(CSRF_COOKIE_NAME, "", getCookieOptions(expired, false));
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { userId } });
}
