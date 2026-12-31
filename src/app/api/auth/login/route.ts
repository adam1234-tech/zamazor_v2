import { NextRequest, NextResponse } from "next/server";
import { createSession } from "@/lib/auth";
import { assertSameOriginRequest } from "@/lib/csrf";
import { prisma } from "@/lib/db";
import { AuthError, toErrorResponse } from "@/lib/errors";
import { verifyPassword } from "@/lib/password";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    assertSameOriginRequest(request.headers);
    const ip = extractClientIp(request.headers);
    await consumeRateLimit({
      key: `auth-login-ip:${ip}`,
      limit: 20,
      windowSeconds: 900,
      errorMessage: "Trop de tentatives de connexion. Réessayez dans quelques minutes.",
    });

    const parsed = loginSchema.parse(await request.json());

    await consumeRateLimit({
      key: `auth-login-email:${parsed.email}`,
      limit: 10,
      windowSeconds: 900,
      errorMessage: "Compte temporairement protégé. Réessayez plus tard.",
    });

    const user = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: {
        id: true,
        email: true,
        fullName: true,
        phoneNormalized: true,
        role: true,
        passwordHash: true,
      },
    });

    if (!user) {
      throw new AuthError("Email ou mot de passe incorrect.");
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      throw new AuthError("Email ou mot de passe incorrect.");
    }

    await createSession({
      userId: user.id,
      userAgent: request.headers.get("user-agent"),
      ipAddress: ip,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          phoneNormalized: user.phoneNormalized,
          role: user.role,
        },
      },
      { status: 200 },
    );
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
