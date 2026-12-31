export function readBrowserCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`).exec(document.cookie);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export function getCsrfHeader(): Record<string, string> {
  const token = readBrowserCookie("zamazor_csrf");
  return token ? { "x-csrf-token": token } : {};
}
