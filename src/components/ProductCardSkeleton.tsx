export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col rounded-md border border-[#D5D9D9] bg-white p-3">
      <div className="aspect-square w-full animate-pulse rounded bg-[#EAEDED]" />
      <div className="mt-3 h-3 w-1/3 animate-pulse rounded bg-[#EAEDED]" />
      <div className="mt-2 h-4 w-full animate-pulse rounded bg-[#EAEDED]" />
      <div className="mt-1 h-4 w-4/5 animate-pulse rounded bg-[#EAEDED]" />
      <div className="mt-3 h-5 w-1/2 animate-pulse rounded bg-[#EAEDED]" />
      <div className="mt-4 h-9 w-full animate-pulse rounded-md bg-[#EAEDED]" />
    </div>
  );
}
