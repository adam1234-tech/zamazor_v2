import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { createSession } from "@/lib/auth";
import { assertSameOriginRequest } from "@/lib/csrf";
import { prisma } from "@/lib/db";
import { ConflictError, toErrorResponse } from "@/lib/errors";
import { hashPassword } from "@/lib/password";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    assertSameOriginRequest(request.headers);
    const ip = extractClientIp(request.headers);
    await consumeRateLimit({
      key: `auth-register:${ip}`,
      limit: 10,
      windowSeconds: 900,
      errorMessage: "Trop de tentatives d'inscription. Réessayez plus tard.",
    });

    const parsed = registerSchema.parse(await request.json());

    const existing = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictError("Un compte existe déjà avec cette adresse email.");
    }

    const passwordHash = await hashPassword(parsed.password);
    const user = await prisma.user.create({
      data: {
        email: parsed.email,
        passwordHash,
        fullName: parsed.fullName,
        phoneNormalized: parsed.phone ?? null,
        role: Role.CUSTOMER,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phoneNormalized: true,
        role: true,
      },
    });

    await createSession({
      userId: user.id,
      userAgent: request.headers.get("user-agent"),
      ipAddress: ip,
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
