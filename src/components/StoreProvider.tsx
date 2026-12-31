"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Info, XCircle } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/types";
import { getCsrfHeader } from "@/lib/client-cookies";
import { getDictionary } from "@/lib/i18n/client";
import type { ProductCardDTO } from "@/lib/catalog";

export interface CartItem {
  variantId: string;
  productId: string;
  slug: string;
  sku: string;
  title: string;
  variantLabel: string;
  imageUrl: string;
  unitPriceCentimes: number;
  stockQty: number;
  quantity: number;
}

export interface StoreUser {
  id: string;
  fullName: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
}

interface ToastState {
  id: number;
  message: string;
  kind: "success" | "error" | "info";
}

interface StoreContextValue {
  hydrated: boolean;
  locale: Locale;
  dict: Dictionary;
  setLocale: (next: Locale) => Promise<void>;
  user: StoreUser | null;
  setUser: (next: StoreUser | null) => void;
  freeShippingThresholdCentimes: number;
  preferredCity: string;
  setPreferredCity: (city: string) => void;
  cart: CartItem[];
  cartCount: number;
  cartSubtotalCentimes: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateCartQty: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  recentlyViewed: ProductCardDTO[];
  recordRecentlyViewed: (product: ProductCardDTO) => void;
  notify: (message: string, kind?: "success" | "error" | "info") => void;
  couponCode: string;
  setCouponCode: (code: string) => void;
}

const CART_STORAGE_KEY = "zamazor_cart_v1";
const WISHLIST_STORAGE_KEY = "zamazor_wishlist_v1";
const RECENT_STORAGE_KEY = "zamazor_recent_v1";
const CITY_STORAGE_KEY = "zamazor_city_v1";
const COUPON_STORAGE_KEY = "zamazor_coupon_v1";

const StoreContext = createContext<StoreContextValue | null>(null);

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (err: unknown) {
    console.warn(`[Zamazor storage read] ${key}`, err);
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err: unknown) {
    console.warn(`[Zamazor storage write] ${key}`, err);
  }
}

export function StoreProvider({
  children,
  initialLocale,
  initialDict,
  initialUser,
  initialWishlistIds,
  freeShippingThresholdCentimes,
}: {
  children: React.ReactNode;
  initialLocale: Locale;
  initialDict: Dictionary;
  initialUser: StoreUser | null;
  initialWishlistIds: string[];
  freeShippingThresholdCentimes: number;
}) {
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [dict, setDict] = useState<Dictionary>(initialDict);
  const [user, setUser] = useState<StoreUser | null>(initialUser);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>(initialWishlistIds);
  const [recentlyViewed, setRecentlyViewed] = useState<ProductCardDTO[]>([]);
  const [preferredCity, setPreferredCityState] = useState("Casablanca");
  const [couponCode, setCouponCodeState] = useState("");
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    setCart(safeReadJson<CartItem[]>(CART_STORAGE_KEY, []));
    setRecentlyViewed(safeReadJson<ProductCardDTO[]>(RECENT_STORAGE_KEY, []));
    const storedCity = safeReadJson<string>(CITY_STORAGE_KEY, "Casablanca");
    if (typeof storedCity === "string" && storedCity.trim().length > 0) {
      setPreferredCityState(storedCity);
    }
    const storedCoupon = safeReadJson<string>(COUPON_STORAGE_KEY, "");
    if (typeof storedCoupon === "string") {
      setCouponCodeState(storedCoupon);
    }
    if (!initialUser) {
      setWishlistIds(safeReadJson<string[]>(WISHLIST_STORAGE_KEY, []));
    }
    setHydrated(true);
  }, [initialUser]);

  const notify = useCallback(
    (message: string, kind: "success" | "error" | "info" = "success") => {
      const id = Date.now();
      setToast({ id, message, kind });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3200);
    },
    [],
  );

  const setLocale = useCallback(
    async (next: Locale) => {
      try {
        const res = await fetch("/api/locale", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locale: next }),
        });
        if (!res.ok) {
          throw new Error("Impossible de changer la langue.");
        }
        setLocaleState(next);
        setDict(getDictionary(next));
        document.documentElement.lang = next;
        document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
        router.refresh();
      } catch (err: unknown) {
        console.error("[setLocale]", err);
        notify("Impossible de changer la langue pour le moment.", "error");
      }
    },
    [notify, router],
  );

  const setPreferredCity = useCallback((city: string) => {
    setPreferredCityState(city);
    safeWriteJson(CITY_STORAGE_KEY, city);
  }, []);

  const setCouponCode = useCallback((code: string) => {
    const clean = code.trim().toUpperCase();
    setCouponCodeState(clean);
    safeWriteJson(COUPON_STORAGE_KEY, clean);
  }, []);

  const addToCart = useCallback(
    (item: Omit<CartItem, "quantity">, qty = 1) => {
      if (item.stockQty <= 0) {
        notify(dict.common.outOfStock, "error");
        return;
      }
      const safeQty = Math.max(1, Math.min(qty, item.stockQty, 50));
      setCart((prev) => {
        const existingIndex = prev.findIndex((x) => x.variantId === item.variantId);
        let next: CartItem[];
        if (existingIndex >= 0) {
          next = prev.map((entry, idx) =>
            idx === existingIndex
              ? {
                  ...entry,
                  unitPriceCentimes: item.unitPriceCentimes,
                  stockQty: item.stockQty,
                  quantity: Math.min(entry.quantity + safeQty, item.stockQty, 50),
                }
              : entry,
          );
        } else {
          next = [...prev, { ...item, quantity: safeQty }];
        }
        safeWriteJson(CART_STORAGE_KEY, next);
        return next;
      });
      notify(dict.common.addedToCart, "success");
      setIsCartOpen(true);
    },
    [dict.common.addedToCart, dict.common.outOfStock, notify],
  );

  const updateCartQty = useCallback((variantId: string, quantity: number) => {
    setCart((prev) => {
      const next =
        quantity <= 0
          ? prev.filter((item) => item.variantId !== variantId)
          : prev.map((item) =>
              item.variantId === variantId
                ? {
                    ...item,
                    quantity: Math.max(1, Math.min(quantity, item.stockQty, 50)),
                  }
                : item,
            );
      safeWriteJson(CART_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => {
      const next = prev.filter((item) => item.variantId !== variantId);
      safeWriteJson(CART_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    safeWriteJson(CART_STORAGE_KEY, []);
    setCouponCodeState("");
    safeWriteJson(COUPON_STORAGE_KEY, "");
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const currentlySaved = wishlistIds.includes(productId);
      const nextLocal = currentlySaved
        ? wishlistIds.filter((id) => id !== productId)
        : [productId, ...wishlistIds];

      setWishlistIds(nextLocal);

      if (!user) {
        safeWriteJson(WISHLIST_STORAGE_KEY, nextLocal);
        notify(
          currentlySaved
            ? dict.product.removedFromWishlist
            : dict.product.addedToWishlist,
          "info",
        );
        return;
      }

      try {
        const res = await fetch("/api/wishlist", {
          method: currentlySaved ? "DELETE" : "POST",
          headers: {
            "Content-Type": "application/json",
            ...getCsrfHeader(),
          },
          body: JSON.stringify({ productId }),
        });
        if (!res.ok) {
          throw new Error("Wishlist sync failed");
        }
        notify(
          currentlySaved
            ? dict.product.removedFromWishlist
            : dict.product.addedToWishlist,
          "info",
        );
      } catch (err: unknown) {
        console.error("[toggleWishlist]", err);
        setWishlistIds(wishlistIds);
        notify("Impossible de mettre à jour vos favoris.", "error");
      }
    },
    [dict.product.addedToWishlist, dict.product.removedFromWishlist, notify, user, wishlistIds],
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds],
  );

  const recordRecentlyViewed = useCallback((product: ProductCardDTO) => {
    setRecentlyViewed((prev) => {
      const deduped = [product, ...prev.filter((item) => item.id !== product.id)].slice(
        0,
        8,
      );
      safeWriteJson(RECENT_STORAGE_KEY, deduped);
      return deduped;
    });
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const cartSubtotalCentimes = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPriceCentimes * item.quantity, 0),
    [cart],
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      hydrated,
      locale,
      dict,
      setLocale,
      user,
      setUser,
      freeShippingThresholdCentimes,
      preferredCity,
      setPreferredCity,
      cart,
      cartCount,
      cartSubtotalCentimes,
      isCartOpen,
      openCart: () => setIsCartOpen(true),
      closeCart: () => setIsCartOpen(false),
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      wishlistIds,
      toggleWishlist,
      isWishlisted,
      recentlyViewed,
      recordRecentlyViewed,
      notify,
      couponCode,
      setCouponCode,
    }),
    [
      hydrated,
      locale,
      dict,
      setLocale,
      user,
      freeShippingThresholdCentimes,
      preferredCity,
      setPreferredCity,
      cart,
      cartCount,
      cartSubtotalCentimes,
      isCartOpen,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      wishlistIds,
      toggleWishlist,
      isWishlisted,
      recentlyViewed,
      recordRecentlyViewed,
      notify,
      couponCode,
      setCouponCode,
    ],
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 end-5 z-[70] flex max-w-sm items-center gap-2.5 rounded-md border border-[#D5D9D9] bg-white px-4 py-3 text-sm font-medium text-[#0F1111] shadow-lg"
        >
          {toast.kind === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#067D62]" />
          ) : toast.kind === "error" ? (
            <XCircle className="h-4 w-4 shrink-0 text-[#B12704]" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#007185]" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
