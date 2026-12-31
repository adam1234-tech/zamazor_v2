# Zamazor — Morocco COD E-Commerce Marketplace

Production-grade marketplace storefront and protected `/admin` back-office built with **Next.js (App Router, TypeScript strict)**, **Tailwind CSS v4**, **PostgreSQL + Prisma ORM**, **Zod**, and **React Hook Form**.

## Key Architecture Guarantees

- **Centime-Safe Money Integrity:** Every price, discount, shipping fee, and order total is stored as an integer in MAD centimes (`100` = `1.00 DH`). Zero floating-point currency math.
- **Oversell-Proof Atomic COD Checkout:** `createCodOrderAtomic()` runs inside `prisma.$transaction` with sorted `SELECT ... FOR UPDATE` row locking on `ProductVariant` and `Coupon`, server-side price/shipping recomputation, and `idempotencyKey` replay protection.
- **Auth, Sessions & RBAC:** Salted `scrypt` password hashing with `timingSafeEqual`, opaque 32-byte session tokens stored SHA-256 hashed in PostgreSQL, `HttpOnly` + `SameSite=Lax` + `Secure` (prod) cookies, per-session CSRF token + Same-Origin checks, DB-backed rate limiting, and explicit `requireAdmin()` DB role verification on every `/admin` page and `/api/admin/**` route.
- **Morocco Locale & WhatsApp:** French (`fr`) default with working Arabic (`ar`, `dir="rtl"`) and English (`en`) switching, `+212`/`00212`/`212`/`06`/`07` phone normalization, zone-based shipping (`25` / `35` / `45 DH`, free at `499.00 DH`), sample coupon `ZAMAZOR10` (10% off, min `200.00 DH`), and strictly `encodeURIComponent`-encoded `https://wa.me/...` confirmation & outreach links.
- **Upload Security:** Magic-byte validation (JPEG, PNG, WebP only; SVG blocked on user uploads), 5 MB limit, pluggable `local` disk (dev) or `s3`-compatible object storage (prod).
- **CSV Safety:** Formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`) + UTF-8 BOM for Microsoft Excel compatibility.

## Quick Start (Local Development)

```powershell
# 1. Configure environment
Copy-Item .env.example .env
# Edit .env — set a strong SESSION_SECRET, ADMIN_PASSWORD, and WHATSAPP_MERCHANT_NUMBER

# 2. Start PostgreSQL 16
docker compose up -d postgres

# 3. Install dependencies & initialize database
npm install
npx prisma validate
npx prisma generate
npx prisma db push
npm run db:seed

# 4. Run checks & unit verification
npx tsc --noEmit
npm run lint
npm run verify
npm run build

# 5. Start the application
npm run dev
```

Open:
- Storefront: `http://localhost:3000`
- Catalog: `http://localhost:3000/products`
- Checkout (COD): `http://localhost:3000/checkout`
- Guest Order Lookup: `http://localhost:3000/orders` (seeded demo orders: `ZMZ-2026-100001` / `+212661234567`, `ZMZ-2026-100002` / `+212670987654`)
- Admin Login: `http://localhost:3000/admin/login` (credentials from `ADMIN_EMAIL` & `ADMIN_PASSWORD` in `.env`)

## Live Auth & Race-Condition Verification

1. **Auth-Bypass Probe:** With the app running locally:
   ```powershell
   $env:TEST_BASE_URL="http://localhost:3000"
   npx tsx scripts/verify.ts --live
   ```
   Confirms unauthenticated `/api/admin/**` routes return HTTP `401`.
2. **Oversell Race-Condition Check:** Target one of the seeded low-stock variants (e.g., `ZMZ-MC-001-CRM`, `stockQty: 2`). Send two concurrent `POST /api/orders` requests each requesting `quantity: 2` with distinct `idempotencyKey` values. One succeeds (`201`) and the second fails atomically with HTTP `409 INSUFFICIENT_STOCK` — stock never goes negative.
3. **Production Deployment (Docker):**
   ```bash
   docker compose --profile app up -d --build
   ```
   Set `STORAGE_DRIVER=s3` with S3/R2/Supabase Storage credentials, strong `SESSION_SECRET` (`openssl rand -hex 32`), HTTPS `APP_URL`/`TRUSTED_ORIGINS`, and a real `WHATSAPP_MERCHANT_NUMBER`.
