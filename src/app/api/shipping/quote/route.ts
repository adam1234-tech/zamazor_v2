import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { toErrorResponse } from "@/lib/errors";
import { calculateShippingQuote } from "@/lib/shipping";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const city = (sp.get("city") ?? "Casablanca").trim().slice(0, 80);
    const subtotalRaw = Number.parseInt(sp.get("subtotalCentimes") ?? "0", 10);
    const subtotalCentimes =
      Number.isSafeInteger(subtotalRaw) && subtotalRaw >= 0 ? subtotalRaw : 0;

    const quote = await calculateShippingQuote(prisma, {
      city,
      subtotalCentimes,
    });

    return NextResponse.json(quote, { status: 200 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
