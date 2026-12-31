import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toErrorResponse } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await requireUser();
    const orders = await prisma.order.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        items: {
          select: {
            id: true,
            titleSnapshot: true,
            variantLabelSnapshot: true,
            quantity: true,
            lineTotalCentimes: true,
            imageSnapshot: true,
            productSlugSnapshot: true,
          },
        },
      },
    });
    return NextResponse.json({ orders }, { status: 200 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
