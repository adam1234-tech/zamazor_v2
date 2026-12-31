import { NextRequest, NextResponse } from "next/server";
import { queryCatalog } from "@/lib/catalog";
import { toErrorResponse } from "@/lib/errors";
import { catalogFilterSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const parsed = catalogFilterSchema.parse({
      q: sp.get("q") ?? undefined,
      category: sp.get("category") ?? undefined,
      minPrice: sp.get("minPrice") ?? undefined,
      maxPrice: sp.get("maxPrice") ?? undefined,
      minRating: sp.get("minRating") ?? undefined,
      inStock: sp.get("inStock") ?? undefined,
      deals: sp.get("deals") ?? undefined,
      sort: sp.get("sort") ?? undefined,
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });

    const result = await queryCatalog(parsed);
    return NextResponse.json(result, { status: 200 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
