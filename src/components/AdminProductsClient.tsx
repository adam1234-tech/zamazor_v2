"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Archive,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { getCsrfHeader } from "@/lib/client-cookies";
import {
  formatMad,
  formatMadPlain,
  parseMadInputToCentimes,
} from "@/lib/money";
import { useStore } from "@/components/StoreProvider";

export interface AdminCategoryOption {
  id: string;
  nameFr: string;
  slug: string;
}

export interface AdminProductRow {
  id: string;
  slug: string;
  sku: string;
  barcode: string | null;
  brand: string;
  categoryId: string;
  titleFr: string;
  titleAr: string;
  titleEn: string;
  descriptionFr: string;
  descriptionAr: string;
  descriptionEn: string;
  tags: string[];
  specs: Array<{ label: string; value: string }>;
  basePriceCentimes: number;
  compareAtPriceCentimes: number | null;
  isFeatured: boolean;
  isDeal: boolean;
  isActive: boolean;
  isArchived: boolean;
  category: { id: string; nameFr: string; slug: string };
  images: Array<{ url: string; alt: string; sortOrder: number; isPrimary: boolean }>;
  variants: Array<{
    id?: string;
    sku: string;
    label: string;
    color: string | null;
    size: string | null;
    spec: string | null;
    priceCentimes: number;
    compareAtPriceCentimes: number | null;
    stockQty: number;
    lowStockThreshold: number;
    isDefault: boolean;
    isActive: boolean;
  }>;
}

interface VariantDraft {
  id?: string;
  sku: string;
  label: string;
  priceDh: string;
  compareAtDh: string;
  stockQty: string;
  lowStockThreshold: string;
  isDefault: boolean;
}

interface ImageDraft {
  url: string;
  alt: string;
  isPrimary: boolean;
}

function emptyVariant(): VariantDraft {
  return {
    sku: "",
    label: "Standard",
    priceDh: "199.00",
    compareAtDh: "",
    stockQty: "10",
    lowStockThreshold: "5",
    isDefault: true,
  };
}

export function AdminProductsClient({
  initialProducts,
  categories,
}: {
  initialProducts: AdminProductRow[];
  categories: AdminCategoryOption[];
}) {
  const { notify } = useStore();
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form fields
  const [titleFr, setTitleFr] = useState("");
  const [titleAr, setTitleAr] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [brand, setBrand] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [descriptionFr, setDescriptionFr] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [specs, setSpecs] = useState<Array<{ label: string; value: string }>>([]);
  const [tagsRaw, setTagsRaw] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isDeal, setIsDeal] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [images, setImages] = useState<ImageDraft[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [variants, setVariants] = useState<VariantDraft[]>([emptyVariant()]);

  const openCreateModal = () => {
    setEditingId(null);
    setTitleFr("");
    setTitleAr("");
    setTitleEn("");
    setSlug("");
    setSku("");
    setBarcode("");
    setBrand("");
    setCategoryId(categories[0]?.id ?? "");
    setDescriptionFr("");
    setDescriptionAr("");
    setDescriptionEn("");
    setSpecs([]);
    setTagsRaw("");
    setIsFeatured(false);
    setIsDeal(false);
    setIsActive(true);
    setImages([{ url: "/products/placeholder.svg", alt: "Produit Zamazor", isPrimary: true }]);
    setNewImageUrl("");
    setVariants([emptyVariant()]);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: AdminProductRow) => {
    setEditingId(product.id);
    setTitleFr(product.titleFr);
    setTitleAr(product.titleAr);
    setTitleEn(product.titleEn);
    setSlug(product.slug);
    setSku(product.sku);
    setBarcode(product.barcode ?? "");
    setBrand(product.brand);
    setCategoryId(product.categoryId);
    setDescriptionFr(product.descriptionFr);
    setDescriptionAr(product.descriptionAr);
    setDescriptionEn(product.descriptionEn);
    setSpecs(product.specs);
    setTagsRaw(product.tags.join(", "));
    setIsFeatured(product.isFeatured);
    setIsDeal(product.isDeal);
    setIsActive(product.isActive);
    setImages(
      product.images.map((img) => ({
        url: img.url,
        alt: img.alt,
        isPrimary: img.isPrimary,
      })),
    );
    setNewImageUrl("");
    setVariants(
      product.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        label: v.label,
        priceDh: formatMadPlain(v.priceCentimes),
        compareAtDh: v.compareAtPriceCentimes
          ? formatMadPlain(v.compareAtPriceCentimes)
          : "",
        stockQty: String(v.stockQty),
        lowStockThreshold: String(v.lowStockThreshold),
        isDefault: v.isDefault,
      })),
    );
    setFormError(null);
    setModalOpen(true);
  };

  const handleUploadFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFormError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/uploads", {
        method: "POST",
        headers: getCsrfHeader(),
        body: formData,
      });
      const payload = (await res.json()) as {
        url?: string;
        error?: { message?: string };
      };
      if (!res.ok || !payload.url) {
        setFormError(payload.error?.message ?? "Échec de l'upload.");
        return;
      }
      setImages((prev) => [
        ...prev,
        { url: payload.url!, alt: titleFr || file.name, isPrimary: prev.length === 0 },
      ]);
      notify("Image uploadée.", "success");
    } catch (err: unknown) {
      console.error("[AdminProducts upload]", err);
      setFormError("Erreur réseau lors de l'upload.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const mappedVariants = variants.map((v, idx) => ({
        ...(v.id ? { id: v.id } : {}),
        sku: v.sku.trim(),
        label: v.label.trim(),
        priceCentimes: parseMadInputToCentimes(v.priceDh),
        compareAtPriceCentimes: v.compareAtDh.trim()
          ? parseMadInputToCentimes(v.compareAtDh)
          : null,
        stockQty: Math.max(0, Number.parseInt(v.stockQty, 10) || 0),
        lowStockThreshold: Math.max(0, Number.parseInt(v.lowStockThreshold, 10) || 5),
        isDefault: v.isDefault || idx === 0,
        isActive: true,
      }));

      const defaultVariant =
        mappedVariants.find((v) => v.isDefault) ?? mappedVariants[0];
      if (!defaultVariant) {
        throw new Error("Au moins une variante est requise.");
      }

      const payload = {
        slug: slug.trim().toLowerCase(),
        sku: sku.trim(),
        barcode: barcode.trim() || null,
        brand: brand.trim(),
        categoryId,
        titleFr: titleFr.trim(),
        titleAr: titleAr.trim() || titleFr.trim(),
        titleEn: titleEn.trim() || titleFr.trim(),
        descriptionFr: descriptionFr.trim(),
        descriptionAr: descriptionAr.trim() || descriptionFr.trim(),
        descriptionEn: descriptionEn.trim() || descriptionFr.trim(),
        tags: tagsRaw
          .split(",")
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean),
        specsJson: specs,
        basePriceCentimes: defaultVariant.priceCentimes,
        compareAtPriceCentimes: defaultVariant.compareAtPriceCentimes,
        isFeatured,
        isDeal,
        isActive,
        images: images.map((img, idx) => ({
          url: img.url,
          alt: img.alt || titleFr,
          sortOrder: idx,
          isPrimary: img.isPrimary || idx === 0,
        })),
        variants: mappedVariants,
      };

      const res = await fetch(
        editingId ? `/api/admin/products/${editingId}` : "/api/admin/products",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json", ...getCsrfHeader() },
          body: JSON.stringify(payload),
        },
      );
      const data = (await res.json()) as {
        product?: AdminProductRow;
        error?: { message?: string };
      };
      if (!res.ok || !data.product) {
        setFormError(data.error?.message ?? "Erreur lors de l'enregistrement.");
        return;
      }

      setProducts((prev) =>
        editingId
          ? prev.map((p) => (p.id === editingId ? data.product! : p))
          : [data.product!, ...prev],
      );
      setModalOpen(false);
      notify(editingId ? "Produit mis à jour." : "Produit créé.", "success");
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Données invalides.");
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (product: AdminProductRow) => {
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getCsrfHeader() },
        body: JSON.stringify({
          isArchived: !product.isArchived,
          isActive: product.isArchived,
        }),
      });
      const data = (await res.json()) as {
        product?: AdminProductRow;
        error?: { message?: string };
      };
      if (!res.ok || !data.product) {
        notify(data.error?.message ?? "Action impossible.", "error");
        return;
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? data.product! : p)),
      );
      notify(
        data.product.isArchived ? "Produit archivé." : "Produit restauré.",
        "info",
      );
    } catch (err: unknown) {
      console.error("[AdminProducts archive]", err);
      notify("Erreur réseau.", "error");
    }
  };

  const filtered = products.filter((p) => {
    if (!showArchived && p.isArchived) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.titleFr.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5D9D9] pb-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1111]">
            Gestion des produits
          </h1>
          <p className="text-xs text-[#565959]">
            {filtered.length} produit(s) affiché(s)
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="btn-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-bold"
        >
          <Plus className="h-4 w-4" />
          Nouveau produit
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-md border border-[#D5D9D9] bg-white p-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par titre, SKU ou marque..."
          className="min-w-[220px] flex-1 rounded border border-[#D5D9D9] px-3 py-1.5 text-xs"
        />
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#0F1111]">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="h-4 w-4 accent-[#0F1111]"
          />
          Afficher les archivés
        </label>
      </div>

      {/* Products Table */}
      <div className="overflow-x-auto rounded-md border border-[#D5D9D9] bg-white">
        <table className="w-full min-w-[780px] text-start text-xs">
          <thead className="border-b border-[#D5D9D9] bg-[#EAEDED] text-[#0F1111]">
            <tr>
              <th className="px-3 py-2.5 text-start font-bold">Produit</th>
              <th className="px-3 py-2.5 text-start font-bold">SKU</th>
              <th className="px-3 py-2.5 text-start font-bold">Catégorie</th>
              <th className="px-3 py-2.5 text-start font-bold">Prix</th>
              <th className="px-3 py-2.5 text-start font-bold">Stock total</th>
              <th className="px-3 py-2.5 text-start font-bold">État</th>
              <th className="px-3 py-2.5 text-end font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAEDED]">
            {filtered.map((p) => {
              const totalStock = p.variants.reduce((s, v) => s + v.stockQty, 0);
              const imgUrl = p.images[0]?.url ?? "/products/placeholder.svg";
              return (
                <tr key={p.id} className="hover:bg-[#F7F8F8]">
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded border border-[#EAEDED] bg-white">
                        <Image
                          src={imgUrl}
                          alt={p.titleFr}
                          fill
                          sizes="40px"
                          className="object-contain p-0.5"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="max-w-[260px] truncate font-semibold text-[#0F1111]">
                          {p.titleFr}
                        </p>
                        <p className="text-[11px] text-[#565959]">{p.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-[#565959]">
                    {p.sku}
                  </td>
                  <td className="px-3 py-2.5 text-[#565959]">
                    {p.category.nameFr}
                  </td>
                  <td className="px-3 py-2.5 font-bold text-[#0F1111]">
                    {formatMad(p.basePriceCentimes, "fr")}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`rounded-sm px-1.5 py-0.5 font-bold ${
                        totalStock <= 0
                          ? "bg-[#FEF2F2] text-[#B12704]"
                          : totalStock <= 5
                            ? "bg-[#FFFBEB] text-[#B45309]"
                            : "bg-[#ECFDF5] text-[#067D62]"
                      }`}
                    >
                      {totalStock} ({p.variants.length} var.)
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    {p.isArchived ? (
                      <span className="rounded bg-[#EAEDED] px-1.5 py-0.5 font-semibold text-[#565959]">
                        Archivé
                      </span>
                    ) : p.isActive ? (
                      <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 font-semibold text-[#067D62]">
                        Actif
                      </span>
                    ) : (
                      <span className="rounded bg-[#FFFBEB] px-1.5 py-0.5 font-semibold text-[#B45309]">
                        Masqué
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-end">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="btn-secondary inline-flex items-center gap-1 rounded px-2 py-1 text-[11px]"
                      >
                        <Pencil className="h-3 w-3" />
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleArchive(p)}
                        className="btn-secondary inline-flex items-center gap-1 rounded px-2 py-1 text-[11px]"
                      >
                        {p.isArchived ? (
                          <>
                            <RotateCcw className="h-3 w-3" />
                            Restaurer
                          </>
                        ) : (
                          <>
                            <Archive className="h-3 w-3" />
                            Archiver
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-6 w-full max-w-3xl rounded-md border border-[#D5D9D9] bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#EAEDED] pb-3">
              <h2 className="text-lg font-bold text-[#0F1111]">
                {editingId ? "Modifier le produit" : "Créer un produit"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-[#565959] hover:bg-[#F7F8F8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <p className="mb-4 rounded border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B12704]">
                {formError}
              </p>
            )}

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold">Titre (FR) *</label>
                  <input
                    required
                    value={titleFr}
                    onChange={(e) => setTitleFr(e.target.value)}
                    className="w-full rounded border border-[#D5D9D9] px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Slug URL *</label>
                  <input
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="ecouteurs-sans-fil-pro"
                    className="w-full rounded border border-[#D5D9D9] px-2.5 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Titre (AR)</label>
                  <input
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    dir="rtl"
                    className="w-full rounded border border-[#D5D9D9] px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Titre (EN)</label>
                  <input
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="w-full rounded border border-[#D5D9D9] px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">SKU *</label>
                  <input
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full rounded border border-[#D5D9D9] px-2.5 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Marque *</label>
                  <input
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full rounded border border-[#D5D9D9] px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Catégorie *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded border border-[#D5D9D9] bg-white px-2.5 py-2"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nameFr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Code-barres</label>
                  <input
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    className="w-full rounded border border-[#D5D9D9] px-2.5 py-2 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold">Description (FR) *</label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={descriptionFr}
                  onChange={(e) => setDescriptionFr(e.target.value)}
                  className="w-full rounded border border-[#D5D9D9] px-2.5 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">Tags (séparés par virgule)</label>
                <input
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                  placeholder="audio, bluetooth, promo"
                  className="w-full rounded border border-[#D5D9D9] px-2.5 py-2"
                />
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-1.5 font-medium">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-[#0F1111]"
                  />
                  Actif
                </label>
                <label className="flex items-center gap-1.5 font-medium">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-[#0F1111]"
                  />
                  En vedette
                </label>
                <label className="flex items-center gap-1.5 font-medium">
                  <input
                    type="checkbox"
                    checked={isDeal}
                    onChange={(e) => setIsDeal(e.target.checked)}
                    className="accent-[#0F1111]"
                  />
                  Promotion
                </label>
              </div>

              {/* Images */}
              <div className="space-y-2 rounded border border-[#EAEDED] bg-[#F7F8F8] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">Images ({images.length})</span>
                  <label className="btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded px-2.5 py-1">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? "Upload..." : "Uploader (JPG/PNG/WebP)"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void handleUploadFile(e)}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="/products/... ou https://..."
                    className="flex-1 rounded border border-[#D5D9D9] bg-white px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = newImageUrl.trim();
                      if (!trimmed) return;
                      setImages((prev) => [
                        ...prev,
                        {
                          url: trimmed,
                          alt: titleFr || "Image produit",
                          isPrimary: prev.length === 0,
                        },
                      ]);
                      setNewImageUrl("");
                    }}
                    className="btn-secondary rounded px-3 py-1.5"
                  >
                    Ajouter URL
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {images.map((img, idx) => (
                    <div
                      key={`${img.url}-${idx}`}
                      className="relative h-16 w-16 overflow-hidden rounded border border-[#D5D9D9] bg-white"
                    >
                      <Image
                        src={img.url}
                        alt={img.alt}
                        fill
                        sizes="64px"
                        className="object-contain p-0.5"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Supprimer image"
                        className="absolute end-0 top-0 rounded-bl bg-white/90 p-0.5 text-[#B12704]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Variants */}
              <div className="space-y-2 rounded border border-[#EAEDED] bg-[#F7F8F8] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Variantes ({variants.length})</span>
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => [
                        ...prev,
                        { ...emptyVariant(), isDefault: false },
                      ])
                    }
                    className="btn-secondary inline-flex items-center gap-1 rounded px-2 py-1"
                  >
                    <Plus className="h-3 w-3" />
                    Ajouter variante
                  </button>
                </div>
                {variants.map((v, idx) => (
                  <div
                    key={v.id ?? `new-${idx}`}
                    className="grid grid-cols-2 gap-2 rounded border border-[#D5D9D9] bg-white p-2 sm:grid-cols-6"
                  >
                    <input
                      required
                      value={v.sku}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, sku: e.target.value } : row,
                          ),
                        )
                      }
                      placeholder="SKU var."
                      className="rounded border border-[#D5D9D9] px-2 py-1 font-mono"
                    />
                    <input
                      required
                      value={v.label}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, label: e.target.value } : row,
                          ),
                        )
                      }
                      placeholder="Noir / M"
                      className="rounded border border-[#D5D9D9] px-2 py-1"
                    />
                    <input
                      required
                      value={v.priceDh}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, priceDh: e.target.value } : row,
                          ),
                        )
                      }
                      placeholder="Prix DH"
                      className="rounded border border-[#D5D9D9] px-2 py-1"
                    />
                    <input
                      value={v.compareAtDh}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, compareAtDh: e.target.value }
                              : row,
                          ),
                        )
                      }
                      placeholder="Barré DH"
                      className="rounded border border-[#D5D9D9] px-2 py-1"
                    />
                    <input
                      required
                      type="number"
                      min={0}
                      value={v.stockQty}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, stockQty: e.target.value }
                              : row,
                          ),
                        )
                      }
                      placeholder="Stock"
                      className="rounded border border-[#D5D9D9] px-2 py-1"
                    />
                    <button
                      type="button"
                      disabled={variants.length === 1}
                      onClick={() =>
                        setVariants((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="btn-secondary inline-flex items-center justify-center rounded px-2 py-1 text-[#B12704] disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#EAEDED] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary rounded-md px-4 py-2 font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary rounded-md px-5 py-2 font-bold"
                >
                  {saving ? "Enregistrement..." : "Enregistrer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
