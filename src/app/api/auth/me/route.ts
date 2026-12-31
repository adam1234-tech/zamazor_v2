import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { toErrorResponse } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();
    return NextResponse.json(
      { user: session?.user ?? null },
      { status: 200 },
    );
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
