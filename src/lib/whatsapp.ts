import { formatMad, type Locale } from "@/lib/money";
import { toWhatsAppDigits } from "@/lib/morocco";

export interface WhatsAppOrderItemSummary {
  title: string;
  variantLabel: string;
  quantity: number;
  lineTotalCentimes: number;
}

export interface WhatsAppOrderConfirmationPayload {
  merchantNumber: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  city: string;
  neighborhood: string;
  streetAddress: string;
  deliveryNote?: string | null;
  items: WhatsAppOrderItemSummary[];
  subtotalCentimes: number;
  discountCentimes: number;
  couponCode?: string | null;
  shippingCentimes: number;
  totalCentimes: number;
  locale?: Locale;
}

export function sanitizeWhatsAppTarget(phone: string): string {
  const digits = toWhatsAppDigits(phone);
  if (!/^\d{9,15}$/.test(digits)) {
    throw new Error("Invalid WhatsApp phone number format");
  }
  return digits;
}

export function buildWhatsAppUrl(targetPhone: string, message: string): string {
  const cleanPhone = sanitizeWhatsAppTarget(targetPhone);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildOrderConfirmationWhatsAppUrl(
  payload: WhatsAppOrderConfirmationPayload,
): string {
  const locale = payload.locale ?? "fr";
  const lines: string[] = [
    `Bonjour Zamazor, je souhaite confirmer ma commande :`,
    ``,
    `Référence : ${payload.orderCode}`,
    `Nom : ${payload.customerName}`,
    `Téléphone : ${payload.customerPhone}`,
    `Ville : ${payload.city}`,
    `Quartier : ${payload.neighborhood}`,
    `Adresse : ${payload.streetAddress}`,
  ];

  if (payload.deliveryNote && payload.deliveryNote.trim().length > 0) {
    lines.push(`Note : ${payload.deliveryNote.trim()}`);
  }

  lines.push(``, `Articles :`);
  for (const item of payload.items) {
    lines.push(
      `- ${item.quantity}x ${item.title} (${item.variantLabel}) — ${formatMad(item.lineTotalCentimes, locale)}`,
    );
  }

  lines.push(``, `Sous-total : ${formatMad(payload.subtotalCentimes, locale)}`);
  if (payload.discountCentimes > 0) {
    const label = payload.couponCode ? `Remise (${payload.couponCode})` : "Remise";
    lines.push(`${label} : -${formatMad(payload.discountCentimes, locale)}`);
  }
  lines.push(
    `Livraison : ${payload.shippingCentimes === 0 ? "Gratuite" : formatMad(payload.shippingCentimes, locale)}`,
  );
  lines.push(`Total à payer (COD) : ${formatMad(payload.totalCentimes, locale)}`);

  return buildWhatsAppUrl(payload.merchantNumber, lines.join("\n"));
}

export function buildProductQuickBuyWhatsAppUrl(params: {
  merchantNumber: string;
  productTitle: string;
  variantLabel: string;
  sku: string;
  quantity: number;
  unitPriceCentimes: number;
  productUrl: string;
  locale?: Locale;
}): string {
  const locale = params.locale ?? "fr";
  const total = params.unitPriceCentimes * params.quantity;
  const message = [
    `Bonjour Zamazor, je souhaite commander ce produit :`,
    ``,
    `Produit : ${params.productTitle}`,
    `Option : ${params.variantLabel}`,
    `SKU : ${params.sku}`,
    `Quantité : ${params.quantity}`,
    `Prix total estimé : ${formatMad(total, locale)} (hors livraison)`,
    `Lien : ${params.productUrl}`,
  ].join("\n");

  return buildWhatsAppUrl(params.merchantNumber, message);
}

export function buildAdminOrderUpdateWhatsAppUrl(params: {
  customerPhone: string;
  customerName: string;
  orderCode: string;
  status: string;
  totalCentimes: number;
  city: string;
  locale?: Locale;
}): string {
  const locale = params.locale ?? "fr";
  const statusMessages: Record<string, string> = {
    PENDING: `nous avons bien reçu votre commande ${params.orderCode} (${formatMad(params.totalCentimes, locale)}). Merci de confirmer votre disponibilité pour la livraison à ${params.city}.`,
    CONFIRMED: `votre commande ${params.orderCode} est confirmée et va être préparée pour expédition vers ${params.city}.`,
    PACKED: `votre commande ${params.orderCode} est emballée et prête pour remise au livreur.`,
    SHIPPED: `votre commande ${params.orderCode} a été expédiée vers ${params.city}. Montant à prévoir en espèces (COD) : ${formatMad(params.totalCentimes, locale)}.`,
    DELIVERED: `votre commande ${params.orderCode} a bien été livrée. Merci pour votre confiance envers Zamazor !`,
    CANCELLED: `votre commande ${params.orderCode} a été annulée. N'hésitez pas à nous répondre pour toute question.`,
  };

  const detail =
    statusMessages[params.status] ??
    `mise à jour concernant votre commande ${params.orderCode} (${params.status}).`;

  const message = `Bonjour ${params.customerName}, ${detail}`;
  return buildWhatsAppUrl(params.customerPhone, message);
}
