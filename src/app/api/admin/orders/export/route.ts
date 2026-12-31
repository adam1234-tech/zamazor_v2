import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toErrorResponse } from "@/lib/errors";
import { formatMadPlain } from "@/lib/money";
import { codCollectionStatusSchema, orderStatusSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * Escapes CSV cell values and defends against spreadsheet formula injection
 * (prefixing leading =, +, -, @, \t, \r with an apostrophe).
 */
function safeCsvCell(raw: string | number | null | undefined): string {
  const str = String(raw ?? "");
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replaceAll('"', '""')}"`;
}

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const q = sp.get("q")?.trim() ?? "";
    const statusParsed = orderStatusSchema.safeParse(sp.get("status"));
    const codParsed = codCollectionStatusSchema.safeParse(sp.get("codStatus"));

    const where: Prisma.OrderWhereInput = {};
    if (statusParsed.success) where.status = statusParsed.data;
    if (codParsed.success) where.codStatus = codParsed.data;
    if (q) {
      where.OR = [
        { code: { contains: q, mode: "insensitive" } },
        { customerName: { contains: q, mode: "insensitive" } },
        { customerPhone: { contains: q, mode: "insensitive" } },
        { city: { contains: q, mode: "insensitive" } },
      ];
    }

    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 5000,
      include: { items: true },
    });

    const header = [
      "Order Code",
      "Date",
      "Status",
      "COD Status",
      "Payment Method",
      "Customer Name",
      "Phone",
      "City",
      "Neighborhood",
      "Address",
      "Zone",
      "Items",
      "Subtotal (DH)",
      "Discount (DH)",
      "Shipping (DH)",
      "Total (DH)",
      "Coupon",
      "Note",
    ]
      .map(safeCsvCell)
      .join(",");

    const lines = orders.map((order) => {
      const itemsSummary = order.items
        .map((i) => `${i.quantity}x ${i.skuSnapshot} (${i.titleSnapshot})`)
        .join(" | ");

      return [
        order.code,
        order.createdAt.toISOString(),
        order.status,
        order.codStatus,
        order.paymentMethod,
        order.customerName,
        order.customerPhone,
        order.city,
        order.neighborhood,
        order.streetAddress,
        order.shippingZoneCode,
        itemsSummary,
        formatMadPlain(order.subtotalCentimes),
        formatMadPlain(order.discountCentimes),
        formatMadPlain(order.shippingCentimes),
        formatMadPlain(order.totalCentimes),
        order.couponCodeSnapshot ?? "",
        order.deliveryNote ?? "",
      ]
        .map(safeCsvCell)
        .join(",");
    });

    // Include UTF-8 BOM for clean Arabic/French display in Microsoft Excel
    const csvContent = `\uFEFF${[header, ...lines].join("\r\n")}`;
    const filename = `zamazor-orders-${new Date().toISOString().slice(0, 10)}.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
