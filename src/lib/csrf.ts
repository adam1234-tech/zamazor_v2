import { timingSafeEqual } from "node:crypto";
import { getTrustedOrigins } from "@/lib/env";
import { ForbiddenError } from "@/lib/errors";

export const CSRF_HEADER_NAME = "x-csrf-token";
export const CSRF_COOKIE_NAME = "zamazor_csrf";

function extractOrigin(urlValue: string | null): string | null {
  if (!urlValue) return null;
  try {
    return new URL(urlValue).origin.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export function assertSameOriginRequest(headers: Headers): void {
  const trusted = new Set(getTrustedOrigins());
  const requestHost = headers.get("host");
  if (requestHost) {
    trusted.add(`http://${requestHost}`);
    trusted.add(`https://${requestHost}`);
  }

  const origin = extractOrigin(headers.get("origin"));
  if (origin) {
    if (!trusted.has(origin)) {
      throw new ForbiddenError("Cross-origin request blocked");
    }
    return;
  }

  const refererOrigin = extractOrigin(headers.get("referer"));
  if (refererOrigin && !trusted.has(refererOrigin)) {
    throw new ForbiddenError("Cross-origin referer blocked");
  }
}

export function verifyCsrfToken(
  expectedToken: string,
  providedToken: string | null | undefined,
): boolean {
  if (!expectedToken || !providedToken) {
    return false;
  }
  const expectedBuf = Buffer.from(expectedToken, "utf8");
  const providedBuf = Buffer.from(providedToken, "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, providedBuf);
}

export function assertValidCsrf(
  headers: Headers,
  expectedSessionCsrfToken: string,
): void {
  assertSameOriginRequest(headers);
  const provided = headers.get(CSRF_HEADER_NAME);
  if (!verifyCsrfToken(expectedSessionCsrfToken, provided)) {
    throw new ForbiddenError("Invalid or missing CSRF token");
  }
}
