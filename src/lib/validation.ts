import { z } from "zod";
import { normalizeMoroccanPhone } from "@/lib/morocco";

export const moroccanPhoneSchema = z
  .string()
  .trim()
  .min(10, "Le numéro de téléphone est requis")
  .max(20, "Numéro de téléphone trop long")
  .transform((value, ctx) => {
    const normalized = normalizeMoroccanPhone(value);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Numéro marocain invalide (ex: 0612345678, 0712345678 ou +212612345678)",
      });
      return z.NEVER;
    }
    return normalized;
  });

export const orderItemInputSchema = z.object({
  variantId: z.string().trim().min(1, "Variant ID is required"),
  quantity: z.number().int().min(1, "Quantity must be at least 1").max(50, "Maximum 50 units per item"),
});

export const checkoutSchema = z.object({
  idempotencyKey: z
    .string()
    .trim()
    .min(16, "Invalid idempotency key")
    .max(128, "Invalid idempotency key"),
  customerName: z.string().trim().min(2, "Le nom complet est requis").max(120),
  customerPhone: moroccanPhoneSchema,
  customerEmail: z
    .string()
    .trim()
    .email("Adresse email invalide")
    .max(160)
    .optional()
    .or(z.literal("")),
  city: z.string().trim().min(2, "La ville est requise").max(80),
  neighborhood: z.string().trim().min(2, "Le quartier est requis").max(120),
  streetAddress: z.string().trim().min(5, "L'adresse complète est requise").max(250),
  deliveryNote: z.string().trim().max(400).optional().or(z.literal("")),
  paymentMethod: z.enum(["COD", "CMI"]).default("COD"),
  couponCode: z
    .string()
    .trim()
    .toUpperCase()
    .max(40)
    .optional()
    .or(z.literal("")),
  items: z.array(orderItemInputSchema).min(1, "Le panier ne peut pas être vide").max(50),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const couponCheckSchema = z.object({
  code: z.string().trim().toUpperCase().min(2).max(40),
  items: z.array(orderItemInputSchema).min(1).max(50),
  city: z.string().trim().min(1).max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Adresse email invalide").max(160),
  password: z.string().min(1, "Mot de passe requis").max(128),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Nom complet requis").max(120),
  email: z.string().trim().toLowerCase().email("Adresse email invalide").max(160),
  phone: moroccanPhoneSchema.optional(),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .max(128),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default("Domicile"),
  fullName: z.string().trim().min(2).max(120),
  phone: moroccanPhoneSchema,
  city: z.string().trim().min(2).max(80),
  neighborhood: z.string().trim().min(2).max(120),
  street: z.string().trim().min(5).max(250),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
  isDefault: z.boolean().default(false),
});

export const guestOrderLookupSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^ZMZ-\d{4}-[A-Z0-9]{6}$/, "Format attendu : ZMZ-YYYY-XXXXXX"),
  phone: moroccanPhoneSchema,
});

export const reviewSchema = z.object({
  productId: z.string().trim().min(1),
  authorName: z.string().trim().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(100),
  body: z.string().trim().min(5).max(1000),
});

export const catalogFilterSchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  minPrice: z.coerce.number().int().min(0).max(100000000).optional(),
  maxPrice: z.coerce.number().int().min(0).max(100000000).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  inStock: z
    .union([z.literal("true"), z.literal("1"), z.literal("false"), z.literal("0")])
    .optional()
    .transform((v) => v === "true" || v === "1"),
  deals: z
    .union([z.literal("true"), z.literal("1"), z.literal("false"), z.literal("0")])
    .optional()
    .transform((v) => v === "true" || v === "1"),
  sort: z
    .enum(["popular", "newest", "price_asc", "price_desc"])
    .default("popular"),
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
});

export const productSpecSchema = z.object({
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(200),
});

export const adminVariantInputSchema = z.object({
  id: z.string().trim().optional(),
  sku: z.string().trim().min(2).max(60),
  label: z.string().trim().min(1).max(80),
  color: z.string().trim().max(40).optional().nullable(),
  size: z.string().trim().max(40).optional().nullable(),
  spec: z.string().trim().max(80).optional().nullable(),
  priceCentimes: z.number().int().positive("Le prix doit être supérieur à 0"),
  compareAtPriceCentimes: z.number().int().positive().optional().nullable(),
  stockQty: z.number().int().min(0, "Le stock ne peut pas être négatif"),
  lowStockThreshold: z.number().int().min(0).max(1000).default(5),
  isDefault: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const adminImageInputSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .refine(
      (url) =>
        url.startsWith("/") ||
        url.startsWith("https://") ||
        url.startsWith("http://"),
      "Image URL must be relative or http(s)",
    ),
  alt: z.string().trim().min(1).max(160),
  sortOrder: z.number().int().min(0).default(0),
  isPrimary: z.boolean().default(false),
});

export const adminProductCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug invalide (lettres minuscules et tirets)"),
  sku: z.string().trim().min(2).max(60),
  barcode: z.string().trim().max(64).optional().nullable(),
  brand: z.string().trim().min(1).max(80),
  categoryId: z.string().trim().min(1),
  titleFr: z.string().trim().min(2).max(180),
  titleAr: z.string().trim().min(2).max(180),
  titleEn: z.string().trim().min(2).max(180),
  descriptionFr: z.string().trim().min(10).max(4000),
  descriptionAr: z.string().trim().min(2).max(4000),
  descriptionEn: z.string().trim().min(2).max(4000),
  specsJson: z.array(productSpecSchema).default([]),
  tags: z.array(z.string().trim().min(1).max(40)).default([]),
  basePriceCentimes: z.number().int().positive("Le prix doit être positif"),
  compareAtPriceCentimes: z.number().int().positive().optional().nullable(),
  isFeatured: z.boolean().default(false),
  isDeal: z.boolean().default(false),
  isActive: z.boolean().default(true),
  images: z.array(adminImageInputSchema).min(1, "Au moins une image est requise"),
  variants: z.array(adminVariantInputSchema).min(1, "Au moins une variante est requise"),
});

export const adminProductUpdateSchema = adminProductCreateSchema.partial().extend({
  isArchived: z.boolean().optional(),
});

export const orderStatusSchema = z.enum([
  "PENDING",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
]);

export const codCollectionStatusSchema = z.enum([
  "UNPAID",
  "COLLECTED",
  "RETURNED",
]);

export const adminOrderUpdateSchema = z.object({
  status: orderStatusSchema.optional(),
  codStatus: codCollectionStatusSchema.optional(),
  note: z.string().trim().min(1, "Une note interne est recommandée").max(500),
});
