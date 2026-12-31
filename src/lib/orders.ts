import { randomInt } from "node:crypto";
import {
  CodCollectionStatus,
  OrderStatus,
  Prisma,
  StockReason,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  ConflictError,
  InsufficientStockError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import {
  calculateDiscountCentimes,
  calculateLineTotalCentimes,
} from "@/lib/money";
import { getPaymentAdapter } from "@/lib/payment";
import { calculateShippingQuote } from "@/lib/shipping";
import type { CheckoutInput } from "@/lib/validation";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateOrderCode(date = new Date()): string {
  const year = date.getUTCFullYear();
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  }
  return `ZMZ-${year}-${suffix}`;
}

interface LockedVariantRow {
  id: string;
  productId: string;
  sku: string;
  label: string;
  priceCentimes: number;
  stockQty: number;
  isActive: boolean;
}

interface LockedCouponRow {
  id: string;
  code: string;
  type: "PERCENTAGE" | "FIXED_CENTIMES";
  value: number;
  minSubtotalCentimes: number;
  maxDiscountCentimes: number | null;
  usageLimit: number | null;
  usageCount: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
}

function mergeLineItems(items: { variantId: string; quantity: number }[]): Map<string, number> {
  const merged = new Map<string, number>();
  for (const item of items) {
    const nextQty = (merged.get(item.variantId) ?? 0) + item.quantity;
    if (nextQty > 50) {
      throw new ValidationError("Maximum 50 units allowed per product variant per order.");
    }
    merged.set(item.variantId, nextQty);
  }
  return merged;
}

export interface CreatedOrderSummary {
  id: string;
  code: string;
  status: OrderStatus;
  codStatus: CodCollectionStatus;
  paymentMethod: "COD" | "CMI";
  subtotalCentimes: number;
  discountCentimes: number;
  shippingCentimes: number;
  totalCentimes: number;
  couponCodeSnapshot: string | null;
  freeShippingApplied: boolean;
  wasIdempotentReplay: boolean;
}

export async function createCodOrderAtomic(
  input: CheckoutInput,
  actorUserId: string | null,
): Promise<CreatedOrderSummary> {
  const paymentAdapter = getPaymentAdapter(input.paymentMethod);
  if (!paymentAdapter.isActive) {
    await paymentAdapter.initialize({
      orderCode: "PENDING",
      totalCentimes: 0,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerEmail: input.customerEmail || null,
    });
  }

  const mergedQtyByVariant = mergeLineItems(input.items);
  // Lock variants strictly in sorted ID order to prevent deadlocks under concurrent checkouts.
  const sortedVariantIds = Array.from(mergedQtyByVariant.keys()).sort();
  if (sortedVariantIds.length === 0) {
    throw new ValidationError("Order must contain at least one item.");
  }

  return prisma.$transaction(
    async (tx) => {
      // 1. Idempotency check (safe against double-submit / network retries)
      const existingOrder = await tx.order.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
      });
      if (existingOrder) {
        return {
          id: existingOrder.id,
          code: existingOrder.code,
          status: existingOrder.status,
          codStatus: existingOrder.codStatus,
          paymentMethod: existingOrder.paymentMethod,
          subtotalCentimes: existingOrder.subtotalCentimes,
          discountCentimes: existingOrder.discountCentimes,
          shippingCentimes: existingOrder.shippingCentimes,
          totalCentimes: existingOrder.totalCentimes,
          couponCodeSnapshot: existingOrder.couponCodeSnapshot,
          freeShippingApplied: existingOrder.freeShippingApplied,
          wasIdempotentReplay: true,
        };
      }

      // 2. Pessimistic row-level lock on requested variants (prevents overselling)
      const lockedVariants = await tx.$queryRaw<LockedVariantRow[]>`
        SELECT id, "productId", sku, label, "priceCentimes", "stockQty", "isActive"
        FROM "ProductVariant"
        WHERE id IN (${Prisma.join(sortedVariantIds)})
        ORDER BY id ASC
        FOR UPDATE
      `;

      if (lockedVariants.length !== sortedVariantIds.length) {
        throw new NotFoundError("One or more selected products are no longer available.");
      }

      const productIds = Array.from(new Set(lockedVariants.map((v) => v.productId)));
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
        include: {
          images: {
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
          },
        },
      });
      const productById = new Map(products.map((p) => [p.id, p]));

      // 3. Validate availability, active status, stock, and compute centime-safe totals from DB prices
      let subtotalCentimes = 0;
      const lineItemsToCreate: Array<{
        productId: string;
        variantId: string;
        productSlugSnapshot: string;
        titleSnapshot: string;
        variantLabelSnapshot: string;
        skuSnapshot: string;
        imageSnapshot: string;
        unitPriceCentimes: number;
        quantity: number;
        lineTotalCentimes: number;
      }> = [];

      for (const variant of lockedVariants) {
        const quantity = mergedQtyByVariant.get(variant.id);
        if (!quantity || quantity <= 0) {
          throw new ValidationError("Invalid item quantity.");
        }

        const product = productById.get(variant.productId);
        if (!product || !product.isActive || product.isArchived || !variant.isActive) {
          throw new ConflictError(
            `Le produit "${product?.titleFr ?? variant.sku}" n'est plus disponible.`,
          );
        }

        if (variant.stockQty < quantity) {
          throw new InsufficientStockError(
            variant.stockQty === 0
              ? `"${product.titleFr}" (${variant.label}) est en rupture de stock.`
              : `Stock insuffisant pour "${product.titleFr}" (${variant.label}) : ${variant.stockQty} disponible(s).`,
            variant.id,
            quantity,
            variant.stockQty,
          );
        }

        const lineTotalCentimes = calculateLineTotalCentimes(variant.priceCentimes, quantity);
        subtotalCentimes += lineTotalCentimes;

        lineItemsToCreate.push({
          productId: product.id,
          variantId: variant.id,
          productSlugSnapshot: product.slug,
          titleSnapshot: product.titleFr,
          variantLabelSnapshot: variant.label,
          skuSnapshot: variant.sku,
          imageSnapshot: product.images[0]?.url ?? "/products/placeholder.svg",
          unitPriceCentimes: variant.priceCentimes,
          quantity,
          lineTotalCentimes,
        });
      }

      // 4. Optional coupon validation & lock (prevents exceeding usageLimit under concurrency)
      let couponId: string | null = null;
      let couponCodeSnapshot: string | null = null;
      let discountCentimes = 0;

      const normalizedCoupon = input.couponCode?.trim().toUpperCase();
      if (normalizedCoupon) {
        const couponRows = await tx.$queryRaw<LockedCouponRow[]>`
          SELECT id, code, type, value, "minSubtotalCentimes", "maxDiscountCentimes",
                 "usageLimit", "usageCount", "startsAt", "expiresAt", "isActive"
          FROM "Coupon"
          WHERE code = ${normalizedCoupon}
          FOR UPDATE
        `;
        const coupon = couponRows[0];
        const now = new Date();

        if (!coupon || !coupon.isActive) {
          throw new ValidationError("Code promo invalide ou inactif.");
        }
        if (coupon.startsAt && coupon.startsAt > now) {
          throw new ValidationError("Ce code promo n'est pas encore actif.");
        }
        if (coupon.expiresAt && coupon.expiresAt < now) {
          throw new ValidationError("Ce code promo a expiré.");
        }
        if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
          throw new ConflictError("Ce code promo a atteint sa limite d'utilisation.");
        }
        if (subtotalCentimes < coupon.minSubtotalCentimes) {
          throw new ValidationError(
            `Montant minimum requis pour ce code promo : ${(coupon.minSubtotalCentimes / 100).toFixed(2)} DH.`,
          );
        }

        discountCentimes = calculateDiscountCentimes({
          subtotalCentimes,
          type: coupon.type,
          value: coupon.value,
          maxDiscountCentimes: coupon.maxDiscountCentimes,
        });
        couponId = coupon.id;
        couponCodeSnapshot = coupon.code;

        await tx.coupon.update({
          where: { id: coupon.id },
          data: { usageCount: { increment: 1 } },
        });
      }

      // 5. Server-side zone shipping calculation (free shipping threshold applies to subtotal before shipping)
      const shippingQuote = await calculateShippingQuote(tx, {
        city: input.city,
        subtotalCentimes,
      });

      const totalCentimes = Math.max(
        0,
        subtotalCentimes - discountCentimes + shippingQuote.shippingCentimes,
      );

      // 6. Generate collision-safe order reference code (ZMZ-YYYY-XXXXXX)
      let orderCode = generateOrderCode();
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const taken = await tx.order.findUnique({
          where: { code: orderCode },
          select: { id: true },
        });
        if (!taken) break;
        orderCode = generateOrderCode();
      }

      // 7. Create Order + OrderItem snapshots + initial OrderAuditLog
      const order = await tx.order.create({
        data: {
          code: orderCode,
          idempotencyKey: input.idempotencyKey,
          userId: actorUserId,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          customerEmail: input.customerEmail ? input.customerEmail : null,
          city: input.city,
          neighborhood: input.neighborhood,
          streetAddress: input.streetAddress,
          deliveryNote: input.deliveryNote ? input.deliveryNote : null,
          shippingZoneCode: shippingQuote.zoneCode,
          status: OrderStatus.PENDING,
          paymentMethod: input.paymentMethod,
          codStatus: CodCollectionStatus.UNPAID,
          currency: "MAD",
          subtotalCentimes,
          discountCentimes,
          shippingCentimes: shippingQuote.shippingCentimes,
          totalCentimes,
          freeShippingApplied: shippingQuote.freeShippingApplied,
          couponId,
          couponCodeSnapshot,
          items: {
            create: lineItemsToCreate,
          },
          auditLogs: {
            create: {
              actorId: actorUserId,
              actorRole: actorUserId ? "USER" : "GUEST",
              fromStatus: null,
              toStatus: OrderStatus.PENDING,
              fromCodStatus: null,
              toCodStatus: CodCollectionStatus.UNPAID,
              note: "Commande COD créée avec réservation atomique du stock.",
            },
          },
        },
      });

      // 8. Decrement variant stock & log inventory movement + soldCount
      const soldIncrementByProduct = new Map<string, number>();
      for (const line of lineItemsToCreate) {
        await tx.productVariant.update({
          where: { id: line.variantId },
          data: { stockQty: { decrement: line.quantity } },
        });

        await tx.inventoryMovement.create({
          data: {
            variantId: line.variantId,
            orderId: order.id,
            delta: -line.quantity,
            reason: StockReason.ORDER_RESERVE,
            note: `Réservation commande ${order.code}`,
            actorId: actorUserId,
          },
        });

        soldIncrementByProduct.set(
          line.productId,
          (soldIncrementByProduct.get(line.productId) ?? 0) + line.quantity,
        );
      }

      for (const [productId, deltaSold] of soldIncrementByProduct.entries()) {
        await tx.product.update({
          where: { id: productId },
          data: { soldCount: { increment: deltaSold } },
        });
      }

      return {
        id: order.id,
        code: order.code,
        status: order.status,
        codStatus: order.codStatus,
        paymentMethod: order.paymentMethod,
        subtotalCentimes: order.subtotalCentimes,
        discountCentimes: order.discountCentimes,
        shippingCentimes: order.shippingCentimes,
        totalCentimes: order.totalCentimes,
        couponCodeSnapshot: order.couponCodeSnapshot,
        freeShippingApplied: order.freeShippingApplied,
        wasIdempotentReplay: false,
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      maxWait: 5000,
      timeout: 10000,
    },
  );
}

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  CONFIRMED: [OrderStatus.PACKED, OrderStatus.CANCELLED],
  PACKED: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  SHIPPED: [OrderStatus.DELIVERED, OrderStatus.CANCELLED],
  DELIVERED: [],
  CANCELLED: [],
};

export async function transitionOrderStatusAtomic(params: {
  orderId: string;
  actorId: string;
  nextStatus?: OrderStatus;
  nextCodStatus?: CodCollectionStatus;
  note: string;
}) {
  return prisma.$transaction(async (tx) => {
    const orderRows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM "Order" WHERE id = ${params.orderId} FOR UPDATE
    `;
    if (orderRows.length === 0) {
      throw new NotFoundError("Order not found.");
    }

    const order = await tx.order.findUniqueOrThrow({
      where: { id: params.orderId },
      include: { items: true },
    });

    const targetStatus = params.nextStatus ?? order.status;
    const targetCodStatus = params.nextCodStatus ?? order.codStatus;

    if (targetStatus === order.status && targetCodStatus === order.codStatus) {
      throw new ValidationError("No status change requested.");
    }

    if (targetStatus !== order.status) {
      const allowed = ALLOWED_ORDER_TRANSITIONS[order.status];
      if (!allowed.includes(targetStatus)) {
        throw new ConflictError(
          `Transition invalide de ${order.status} vers ${targetStatus}.`,
        );
      }
    }

    const now = new Date();
    const timestampPatch: Partial<{
      confirmedAt: Date;
      shippedAt: Date;
      deliveredAt: Date;
      cancelledAt: Date;
    }> = {};

    if (targetStatus === OrderStatus.CONFIRMED && !order.confirmedAt) {
      timestampPatch.confirmedAt = now;
    } else if (targetStatus === OrderStatus.SHIPPED && !order.shippedAt) {
      timestampPatch.shippedAt = now;
    } else if (targetStatus === OrderStatus.DELIVERED && !order.deliveredAt) {
      timestampPatch.deliveredAt = now;
    } else if (targetStatus === OrderStatus.CANCELLED && !order.cancelledAt) {
      timestampPatch.cancelledAt = now;
    }

    // Restore stock atomically on cancellation
    if (targetStatus === OrderStatus.CANCELLED && order.status !== OrderStatus.CANCELLED) {
      const sortedItems = [...order.items].sort((a, b) =>
        a.variantId.localeCompare(b.variantId),
      );
      for (const item of sortedItems) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQty: { increment: item.quantity } },
        });
        await tx.inventoryMovement.create({
          data: {
            variantId: item.variantId,
            orderId: order.id,
            delta: item.quantity,
            reason: StockReason.ORDER_CANCEL,
            note: `Annulation commande ${order.code}`,
            actorId: params.actorId,
          },
        });
        await tx.product.update({
          where: { id: item.productId },
          data: { soldCount: { decrement: Math.min(item.quantity, 1000) } },
        });
      }
    }

    const updated = await tx.order.update({
      where: { id: order.id },
      data: {
        status: targetStatus,
        codStatus: targetCodStatus,
        ...timestampPatch,
      },
    });

    await tx.orderAuditLog.create({
      data: {
        orderId: order.id,
        actorId: params.actorId,
        actorRole: "ADMIN",
        fromStatus: order.status,
        toStatus: targetStatus,
        fromCodStatus: order.codStatus,
        toCodStatus: targetCodStatus,
        note: params.note,
      },
    });

    return updated;
  });
}
