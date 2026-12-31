export type Locale = "fr" | "ar" | "en";

export const CURRENCY_CODE = "MAD" as const;
export const CENTIMES_PER_DH = 100 as const;

export function assertSafeCentimes(value: number, label = "amount"): number {
  if (!Number.isInteger(value) || !Number.isSafeInteger(value)) {
    throw new Error(`${label} must be a safe integer in centimes`);
  }
  return value;
}

export function assertNonNegativeCentimes(value: number, label = "amount"): number {
  const safe = assertSafeCentimes(value, label);
  if (safe < 0) {
    throw new Error(`${label} cannot be negative`);
  }
  return safe;
}

export function calculateLineTotalCentimes(
  unitPriceCentimes: number,
  quantity: number,
): number {
  assertNonNegativeCentimes(unitPriceCentimes, "unitPriceCentimes");
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("quantity must be a positive integer");
  }
  return assertSafeCentimes(unitPriceCentimes * quantity, "lineTotalCentimes");
}

export function calculatePercentageDiscountCentimes(
  subtotalCentimes: number,
  percent: number,
  maxDiscountCentimes?: number | null,
): number {
  assertNonNegativeCentimes(subtotalCentimes, "subtotalCentimes");
  if (!Number.isInteger(percent) || percent < 0 || percent > 100) {
    throw new Error("percent must be an integer between 0 and 100");
  }
  const raw = Math.floor((subtotalCentimes * percent) / 100);
  const capped =
    typeof maxDiscountCentimes === "number" && maxDiscountCentimes >= 0
      ? Math.min(raw, maxDiscountCentimes)
      : raw;
  return Math.min(capped, subtotalCentimes);
}

export function calculateDiscountCentimes(params: {
  subtotalCentimes: number;
  type: "PERCENTAGE" | "FIXED_CENTIMES";
  value: number;
  maxDiscountCentimes?: number | null;
}): number {
  const subtotal = assertNonNegativeCentimes(params.subtotalCentimes, "subtotalCentimes");
  if (params.type === "PERCENTAGE") {
    return calculatePercentageDiscountCentimes(
      subtotal,
      params.value,
      params.maxDiscountCentimes,
    );
  }
  const fixed = assertNonNegativeCentimes(params.value, "discountValue");
  const capped =
    typeof params.maxDiscountCentimes === "number" && params.maxDiscountCentimes >= 0
      ? Math.min(fixed, params.maxDiscountCentimes)
      : fixed;
  return Math.min(capped, subtotal);
}

export function calculateDiscountPercentOff(
  priceCentimes: number,
  compareAtCentimes: number | null | undefined,
): number | null {
  if (
    typeof compareAtCentimes !== "number" ||
    compareAtCentimes <= priceCentimes ||
    compareAtCentimes <= 0
  ) {
    return null;
  }
  return Math.round(((compareAtCentimes - priceCentimes) * 100) / compareAtCentimes);
}

/**
 * Formats integer centimes strictly without floating-point arithmetic.
 * Example: 24950 -> "249.50 DH" (fr/en) or "249.50 د.م." (ar).
 */
export function formatMad(centimes: number, locale: Locale = "fr"): string {
  const safe = assertSafeCentimes(centimes, "centimes");
  const isNegative = safe < 0;
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / CENTIMES_PER_DH);
  const fraction = abs % CENTIMES_PER_DH;

  const wholeFormatted = whole
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const fractionFormatted = fraction.toString().padStart(2, "0");
  const sign = isNegative ? "-" : "";
  const unit = locale === "ar" ? "د.م." : "DH";

  return `${sign}${wholeFormatted}.${fractionFormatted} ${unit}`;
}

export function formatMadPlain(centimes: number): string {
  const safe = assertSafeCentimes(centimes, "centimes");
  const isNegative = safe < 0;
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / CENTIMES_PER_DH);
  const fraction = abs % CENTIMES_PER_DH;
  return `${isNegative ? "-" : ""}${whole}.${fraction.toString().padStart(2, "0")}`;
}

/**
 * Strictly parses a decimal MAD string entered by an admin (e.g., "249.50" or "249,5")
 * into exact integer centimes without floating-point multiplication errors.
 */
export function parseMadInputToCentimes(input: string): number {
  const normalized = input.trim().replace(/\s+/g, "").replace(",", ".");
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(normalized);
  if (!match) {
    throw new Error("Invalid MAD price format (expected e.g. 249.00)");
  }
  const wholePart = Number.parseInt(match[1] ?? "0", 10);
  const fractionRaw = match[2] ?? "";
  const fractionPart = Number.parseInt(fractionRaw.padEnd(2, "0"), 10);
  return assertSafeCentimes(wholePart * 100 + fractionPart, "parsedCentimes");
}
