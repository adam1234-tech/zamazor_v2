import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { assertSameOriginRequest } from "@/lib/csrf";
import { toErrorResponse } from "@/lib/errors";
import { createCodOrderAtomic } from "@/lib/orders";
import { LAST_ORDER_COOKIE_NAME } from "@/lib/order-labels";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";
import { checkoutSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    assertSameOriginRequest(request.headers);
    const ip = extractClientIp(request.headers);
    await consumeRateLimit({
      key: `checkout:${ip}`,
      limit: 15,
      windowSeconds: 300,
      errorMessage: "Trop de commandes envoyées rapidement. Veuillez patienter.",
    });

    const session = await getSession();
    const parsed = checkoutSchema.parse(await request.json());

    const order = await createCodOrderAtomic(parsed, session?.user.id ?? null);

    const response = NextResponse.json(
      { order },
      { status: order.wasIdempotentReplay ? 200 : 201 },
    );

    // Short-lived HttpOnly proof-of-checkout cookie so /order-confirmed/[code]
    // shows full customer delivery details only to the buyer (or owning user/admin).
    response.cookies.set(LAST_ORDER_COOKIE_NAME, order.code, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 2, // 2 hours
    });

    return response;
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
