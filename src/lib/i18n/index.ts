import { cookies } from "next/headers";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import type { Dictionary, Locale } from "@/lib/i18n/types";
import { PUBLIC_CONFIG } from "@/lib/env";

export type { Dictionary, Locale };

export const LOCALE_COOKIE_NAME = "zamazor_locale";
export const SUPPORTED_LOCALES: readonly Locale[] = ["fr", "ar", "en"] as const;

export function isSupportedLocale(value: string | undefined | null): value is Locale {
  return value === "fr" || value === "ar" || value === "en";
}

export function resolveLocale(value: string | undefined | null): Locale {
  if (isSupportedLocale(value)) {
    return value;
  }
  return PUBLIC_CONFIG.defaultLocale;
}

export async function getRequestLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  return resolveLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);
}

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}

export function getDirection(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

export function interpolate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const val = values[key];
    return val === undefined ? "" : String(val);
  });
}

export function pickLocalized<T extends { [K in `${P}Fr` | `${P}Ar` | `${P}En`]: string }, P extends string>(
  record: T,
  prefix: P,
  locale: Locale,
): string {
  if (locale === "ar") {
    return record[`${prefix}Ar`];
  }
  if (locale === "en") {
    return record[`${prefix}En`];
  }
  return record[`${prefix}Fr`];
}
