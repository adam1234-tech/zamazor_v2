import type { Dictionary } from "@/lib/i18n/types";
import { interpolate } from "@/lib/i18n/client";

export function StockBadge({
  stockQty,
  lowStockThreshold = 5,
  dict,
  showExact = false,
}: {
  stockQty: number;
  lowStockThreshold?: number;
  dict: Dictionary;
  showExact?: boolean;
}) {
  if (stockQty <= 0) {
    return (
      <span className="inline-flex items-center rounded-sm bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#B12704]">
        {dict.common.outOfStock}
      </span>
    );
  }

  if (stockQty <= lowStockThreshold) {
    return (
      <span className="inline-flex items-center rounded-sm bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
        {interpolate(dict.common.onlyLeft, { count: stockQty })}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-sm bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#067D62]">
      {showExact ? `${dict.common.inStock} (${stockQty})` : dict.common.inStock}
    </span>
  );
}
