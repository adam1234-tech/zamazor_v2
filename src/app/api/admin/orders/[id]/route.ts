import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { assertValidCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/db";
import { NotFoundError, toErrorResponse } from "@/lib/errors";
import { transitionOrderStatusAtomic } from "@/lib/orders";
import { adminOrderUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        auditLogs: {
          orderBy: { createdAt: "desc" },
          include: { actor: { select: { fullName: true, email: true } } },
        },
      },
    });
    if (!order) {
      throw new NotFoundError("Order not found");
    }
    return NextResponse.json({ order }, { status: 200 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAdmin();
    assertValidCsrf(request.headers, session.csrfToken);

    const { id } = await context.params;
    const parsed = adminOrderUpdateSchema.parse(await request.json());

    const updated = await transitionOrderStatusAtomic({
      orderId: id,
      actorId: session.user.id,
      nextStatus: parsed.status,
      nextCodStatus: parsed.codStatus,
      note: parsed.note,
    });

    return NextResponse.json({ order: updated }, { status: 200 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
