import { NextRequest, NextResponse } from "next/server";
import { getSession, revokeCurrentSession } from "@/lib/auth";
import { assertSameOriginRequest, assertValidCsrf } from "@/lib/csrf";
import { toErrorResponse } from "@/lib/errors";

export async function POST(request: NextRequest) {
  try {
    assertSameOriginRequest(request.headers);
    const session = await getSession();
    if (session) {
      assertValidCsrf(request.headers, session.csrfToken);
    }
    await revokeCurrentSession();
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
