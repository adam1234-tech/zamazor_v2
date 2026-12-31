import type { OrderStatus } from "@prisma/client";
import { Check, Package, Truck, XCircle, Clock, ShieldCheck } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/types";
import { getOrderStatusLabel, ORDER_STATUS_FLOW } from "@/lib/order-labels";

function StepIcon({ status }: { status: OrderStatus }) {
  switch (status) {
    case "PENDING":
      return <Clock className="h-4 w-4" />;
    case "CONFIRMED":
      return <ShieldCheck className="h-4 w-4" />;
    case "PACKED":
      return <Package className="h-4 w-4" />;
    case "SHIPPED":
      return <Truck className="h-4 w-4" />;
    case "DELIVERED":
      return <Check className="h-4 w-4" />;
    case "CANCELLED":
      return <XCircle className="h-4 w-4" />;
  }
}

export function OrderStatusTimeline({
  status,
  dict,
}: {
  status: OrderStatus;
  dict: Dictionary;
}) {
  if (status === "CANCELLED") {
    return (
      <div className="flex items-center gap-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#B12704]">
        <XCircle className="h-5 w-5 shrink-0" />
        <span>{dict.orders.statusCancelled}</span>
      </div>
    );
  }

  const currentIdx = ORDER_STATUS_FLOW.indexOf(status);

  return (
    <ol className="grid grid-cols-1 gap-3 sm:grid-cols-5">
      {ORDER_STATUS_FLOW.map((step, idx) => {
        const isDone = idx <= currentIdx;
        const isCurrent = idx === currentIdx;
        return (
          <li
            key={step}
            className={`flex items-center gap-2.5 rounded-md border px-3 py-2.5 sm:flex-col sm:text-center ${
              isCurrent
                ? "border-[#007185] bg-[#F0F8FA] text-[#0F1111]"
                : isDone
                  ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#067D62]"
                  : "border-[#EAEDED] bg-[#F7F8F8] text-[#565959]"
            }`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                isCurrent
                  ? "bg-[#007185] text-white"
                  : isDone
                    ? "bg-[#067D62] text-white"
                    : "bg-[#D5D9D9] text-[#565959]"
              }`}
            >
              <StepIcon status={step} />
            </span>
            <span className="text-xs font-bold leading-tight">
              {getOrderStatusLabel(step, dict)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
