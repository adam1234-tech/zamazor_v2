import type { CodCollectionStatus, OrderStatus } from "@prisma/client";
import type { Dictionary } from "@/lib/i18n/types";

export const LAST_ORDER_COOKIE_NAME = "zamazor_last_order";

export const ORDER_STATUS_FLOW: readonly OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
] as const;

export function getOrderStatusLabel(status: OrderStatus, dict: Dictionary): string {
  switch (status) {
    case "PENDING":
      return dict.orders.statusPending;
    case "CONFIRMED":
      return dict.orders.statusConfirmed;
    case "PACKED":
      return dict.orders.statusPacked;
    case "SHIPPED":
      return dict.orders.statusShipped;
    case "DELIVERED":
      return dict.orders.statusDelivered;
    case "CANCELLED":
      return dict.orders.statusCancelled;
  }
}

export function getOrderStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case "PENDING":
      return "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]";
    case "CONFIRMED":
      return "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]";
    case "PACKED":
      return "bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]";
    case "SHIPPED":
      return "bg-[#ECFEFF] text-[#0E7490] border-[#A5F3FC]";
    case "DELIVERED":
      return "bg-[#ECFDF5] text-[#067D62] border-[#A7F3D0]";
    case "CANCELLED":
      return "bg-[#FEF2F2] text-[#B12704] border-[#FECACA]";
  }
}

export function getCodStatusLabel(
  codStatus: CodCollectionStatus,
  dict: Dictionary,
): string {
  switch (codStatus) {
    case "UNPAID":
      return dict.orders.codUnpaid;
    case "COLLECTED":
      return dict.orders.codCollected;
    case "RETURNED":
      return dict.orders.codReturned;
  }
}

export function getCodStatusBadgeClass(codStatus: CodCollectionStatus): string {
  switch (codStatus) {
    case "UNPAID":
      return "bg-[#F7F8F8] text-[#565959] border-[#D5D9D9]";
    case "COLLECTED":
      return "bg-[#ECFDF5] text-[#067D62] border-[#A7F3D0]";
    case "RETURNED":
      return "bg-[#FEF2F2] text-[#B12704] border-[#FECACA]";
  }
}
