import { ProductCardSkeleton } from "@/components/ProductCardSkeleton";

export default function ProductsLoading() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6">
      <div className="mb-5 h-10 w-64 animate-pulse rounded bg-[#EAEDED]" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-96 animate-pulse rounded-md border border-[#D5D9D9] bg-white lg:col-span-3" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-9">
          {Array.from({ length: 6 }).map((_, idx) => (
            <ProductCardSkeleton key={idx} />
          ))}
        </div>
      </div>
    </div>
  );
}
