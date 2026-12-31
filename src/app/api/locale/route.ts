import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOriginRequest } from "@/lib/csrf";
import { toErrorResponse } from "@/lib/errors";
import { LOCALE_COOKIE_NAME } from "@/lib/i18n/client";

const localeBodySchema = z.object({
  locale: z.enum(["fr", "ar", "en"]),
});

export async function POST(request: NextRequest) {
  try {
    assertSameOriginRequest(request.headers);
    const body = localeBodySchema.parse(await request.json());

    const response = NextResponse.json({ locale: body.locale }, { status: 200 });
    response.cookies.set(LOCALE_COOKIE_NAME, body.locale, {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
