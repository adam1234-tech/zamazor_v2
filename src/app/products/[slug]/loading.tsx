export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6">
      <div className="mb-4 h-4 w-48 animate-pulse rounded bg-[#EAEDED]" />
      <div className="grid grid-cols-1 gap-6 rounded-md border border-[#D5D9D9] bg-white p-6 lg:grid-cols-12">
        <div className="aspect-square animate-pulse rounded bg-[#EAEDED] lg:col-span-5" />
        <div className="space-y-4 lg:col-span-4">
          <div className="h-4 w-24 animate-pulse rounded bg-[#EAEDED]" />
          <div className="h-8 w-full animate-pulse rounded bg-[#EAEDED]" />
          <div className="h-6 w-32 animate-pulse rounded bg-[#EAEDED]" />
          <div className="h-24 w-full animate-pulse rounded bg-[#EAEDED]" />
        </div>
        <div className="h-72 animate-pulse rounded bg-[#EAEDED] lg:col-span-3" />
      </div>
    </div>
  );
}
