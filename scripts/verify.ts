import assert from "node:assert/strict";
import {
  calculateDiscountCentimes,
  calculateDiscountPercentOff,
  calculateLineTotalCentimes,
  formatMad,
  parseMadInputToCentimes,
} from "../src/lib/money";
import {
  normalizeMoroccanPhone,
  resolveZoneCodeForCity,
  SHIPPING_ZONE_DEFAULTS,
} from "../src/lib/morocco";
import { hashPassword, verifyPassword } from "../src/lib/password";
import {
  buildAdminOrderUpdateWhatsAppUrl,
  buildOrderConfirmationWhatsAppUrl,
} from "../src/lib/whatsapp";
import { generateOrderCode } from "../src/lib/orders";
import { checkoutSchema, guestOrderLookupSchema } from "../src/lib/validation";

async function runUnitChecks() {
  // 1. Centime-safe MAD money math
  assert.equal(formatMad(0, "fr"), "0.00 DH");
  assert.equal(formatMad(24900, "fr"), "249.00 DH");
  assert.equal(formatMad(129950, "fr"), "1 299.50 DH");
  assert.equal(formatMad(24900, "ar"), "249.00 د.م.");
  assert.equal(calculateLineTotalCentimes(34900, 3), 104700);
  assert.equal(
    calculateDiscountCentimes({
      subtotalCentimes: 25000,
      type: "PERCENTAGE",
      value: 10,
    }),
    2500,
  );
  assert.equal(
    calculateDiscountCentimes({
      subtotalCentimes: 10000,
      type: "FIXED_CENTIMES",
      value: 50000,
    }),
    10000,
  );
  assert.equal(calculateDiscountPercentOff(34900, 44900), 22);
  // Floating-point trap check: 19.99 * 100 in IEEE-754 is 1998.9999999999998
  assert.equal(parseMadInputToCentimes("19.99"), 1999);
  assert.equal(parseMadInputToCentimes("249,5"), 24950);
  assert.throws(() => parseMadInputToCentimes("249.999"));
  assert.throws(() => calculateLineTotalCentimes(19.99, 1));
  console.log("[PASS] Money math & centime safety");

  // 2. Moroccan phone normalization & city zones
  assert.equal(normalizeMoroccanPhone("0612345678"), "+212612345678");
  assert.equal(normalizeMoroccanPhone("07 12 34 56 78"), "+212712345678");
  assert.equal(normalizeMoroccanPhone("+212 6 12-34-56-78"), "+212612345678");
  assert.equal(normalizeMoroccanPhone("00212712345678"), "+212712345678");
  assert.equal(normalizeMoroccanPhone("212612345678"), "+212612345678");
  assert.equal(normalizeMoroccanPhone("0512345678"), null); // Landline rejected
  assert.equal(normalizeMoroccanPhone("0612345"), null);
  assert.equal(resolveZoneCodeForCity("Meknès"), "ZONE_1");
  assert.equal(resolveZoneCodeForCity("meknes"), "ZONE_1");
  assert.equal(resolveZoneCodeForCity("Tanger"), "ZONE_1");
  assert.equal(resolveZoneCodeForCity("Agadir"), "ZONE_2");
  assert.equal(resolveZoneCodeForCity("Tétouan"), "ZONE_2");
  assert.equal(resolveZoneCodeForCity("Dakhla"), "ZONE_3");
  assert.equal(resolveZoneCodeForCity("Ville Inconnue"), "ZONE_3");
  assert.equal(SHIPPING_ZONE_DEFAULTS.ZONE_1.feeCentimes, 2500);
  assert.equal(SHIPPING_ZONE_DEFAULTS.ZONE_2.feeCentimes, 3500);
  assert.equal(SHIPPING_ZONE_DEFAULTS.ZONE_3.feeCentimes, 4500);
  console.log("[PASS] Moroccan phone normalization & shipping zones");

  // 3. Shared Zod schema validation
  const validCheckout = checkoutSchema.parse({
    idempotencyKey: "zmz-1234567890-abcdef",
    customerName: "Amine Test",
    customerPhone: "0661234567",
    city: "Meknès",
    neighborhood: "Hamria",
    streetAddress: "Avenue Hassan II, Imm 10",
    paymentMethod: "COD",
    items: [{ variantId: "var_1", quantity: 2 }],
  });
  assert.equal(validCheckout.customerPhone, "+212661234567");
  assert.throws(() =>
    guestOrderLookupSchema.parse({ code: "INVALID", phone: "0661234567" }),
  );
  console.log("[PASS] Zod checkout & guest lookup schemas");

  // 4. Order code format
  const code = generateOrderCode(new Date("2026-06-15T00:00:00Z"));
  assert.match(code, /^ZMZ-2026-[A-Z0-9]{6}$/);
  console.log("[PASS] Order code generator:", code);

  // 5. scrypt password hashing & timing-safe check
  const hash = await hashPassword("StrongPass!2026");
  assert.ok(hash.startsWith("scrypt$16384$8$1$"));
  assert.equal(await verifyPassword("StrongPass!2026", hash), true);
  assert.equal(await verifyPassword("WrongPassword!2026", hash), false);
  console.log("[PASS] scrypt password hashing & timingSafeEqual");

  // 6. WhatsApp URL encoding & injection safety
  const waUrl = buildOrderConfirmationWhatsAppUrl({
    merchantNumber: "212612345678",
    orderCode: "ZMZ-2026-TEST01",
    customerName: "Youssef & Salma #1",
    customerPhone: "+212661234567",
    city: "Meknès",
    neighborhood: "Hamria",
    streetAddress: "Rue 10 & 12",
    items: [
      {
        title: "Écouteurs ANC",
        variantLabel: "Noir",
        quantity: 2,
        lineTotalCentimes: 69800,
      },
    ],
    subtotalCentimes: 69800,
    discountCentimes: 6980,
    couponCode: "ZAMAZOR10",
    shippingCentimes: 0,
    totalCentimes: 62820,
    locale: "fr",
  });
  assert.ok(waUrl.startsWith("https://wa.me/212612345678?text="));
  const encodedQuery = waUrl.split("?text=")[1] ?? "";
  assert.ok(!encodedQuery.includes(" "), "WhatsApp text must be URL-encoded");
  assert.ok(!encodedQuery.includes("#"), "Unescaped '#' must not break query");
  const decoded = decodeURIComponent(encodedQuery);
  assert.ok(decoded.includes("ZMZ-2026-TEST01"));
  assert.ok(decoded.includes("Youssef & Salma #1"));
  assert.ok(decoded.includes("628.20 DH"));
  assert.throws(() =>
    buildAdminOrderUpdateWhatsAppUrl({
      customerPhone: "not-a-phone",
      customerName: "Test",
      orderCode: "ZMZ-2026-TEST01",
      status: "PENDING",
      totalCentimes: 10000,
      city: "Rabat",
    }),
  );
  console.log("[PASS] WhatsApp URL encoding & validation");
}

async function runLiveChecks(baseUrl: string) {
  console.log(`\n[LIVE] Running auth-bypass & health probes against ${baseUrl}...`);
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200, "GET /api/health should return 200");

  const adminProductsRes = await fetch(`${baseUrl}/api/admin/products`);
  assert.equal(
    adminProductsRes.status,
    401,
    "Unauthenticated GET /api/admin/products must return 401",
  );

  const adminOrdersRes = await fetch(`${baseUrl}/api/admin/orders`);
  assert.equal(
    adminOrdersRes.status,
    401,
    "Unauthenticated GET /api/admin/orders must return 401",
  );

  const adminExportRes = await fetch(`${baseUrl}/api/admin/orders/export`);
  assert.equal(
    adminExportRes.status,
    401,
    "Unauthenticated GET /api/admin/orders/export must return 401",
  );

  const adminPatchRes = await fetch(`${baseUrl}/api/admin/orders/fake-id`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "CONFIRMED", note: "bypass attempt" }),
  });
  assert.equal(
    adminPatchRes.status,
    401,
    "Unauthenticated PATCH /api/admin/orders/[id] must return 401",
  );
  console.log("[PASS] Unauthenticated /api/admin/** auth-bypass checks (all 401)");
}

async function main() {
  await runUnitChecks();

  const baseUrl = process.env.TEST_BASE_URL?.replace(/\/+$/, "");
  if (process.argv.includes("--live") && baseUrl) {
    await runLiveChecks(baseUrl);
  } else {
    console.log(
      "\n[INFO] Tip: run with TEST_BASE_URL=http://localhost:3000 npx tsx scripts/verify.ts --live while the server is running to probe live auth guards.",
    );
  }
}

main().catch((err: unknown) => {
  console.error("[FAIL]", err);
  process.exitCode = 1;
});
