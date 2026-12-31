import { NextRequest, NextResponse } from "next/server";
import { searchAutocomplete } from "@/lib/catalog";
import { toErrorResponse } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get("q") ?? "";
    const category = request.nextUrl.searchParams.get("category") ?? undefined;
    const results = await searchAutocomplete(q.slice(0, 120), category);
    return NextResponse.json({ results }, { status: 200 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
