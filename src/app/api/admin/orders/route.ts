import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toErrorResponse } from "@/lib/errors";
import { codCollectionStatusSchema, orderStatusSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const q = sp.get("q")?.trim() ?? "";
    const city = sp.get("city")?.trim() ?? "";
    const statusParsed = orderStatusSchema.safeParse(sp.get("status"));
    const codParsed = codCollectionStatusSchema.safeParse(sp.get("codStatus"));
    const pageRaw = Number.parseInt(sp.get("page") ?? "1", 10);
    const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;
    const pageSize = 25;

    const where: Prisma.OrderWhereInput = {};
    if (statusParsed.success) {
      where.status = statusParsed.data;
    }
    if (codParsed.success) {
      where.codStatus = codParsed.data;
    }
    if (city) {
      where.city = { contains: city, mode: "insensitive" };
    }
    if (q) {
      where.OR = [
        { code: { contains: q, mode: "insensitive" } },
        { customerName: { contains: q, mode: "insensitive" } },
        { customerPhone: { contains: q, mode: "insensitive" } },
        { city: { contains: q, mode: "insensitive" } },
      ];
    }

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          _count: { select: { items: true } },
        },
      }),
    ]);

    return NextResponse.json(
      {
        orders: orders.map((o) => ({
          id: o.id,
          code: o.code,
          customerName: o.customerName,
          customerPhone: o.customerPhone,
          city: o.city,
          shippingZoneCode: o.shippingZoneCode,
          status: o.status,
          codStatus: o.codStatus,
          paymentMethod: o.paymentMethod,
          totalCentimes: o.totalCentimes,
          shippingCentimes: o.shippingCentimes,
          itemCount: o._count.items,
          createdAt: o.createdAt.toISOString(),
        })),
        total,
        page,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
      { status: 200 },
    );
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
