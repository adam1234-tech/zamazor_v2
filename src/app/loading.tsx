export default function RootLoading() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6">
      <div className="h-64 animate-pulse rounded-lg border border-[#D5D9D9] bg-white" />
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-lg border border-[#D5D9D9] bg-white"
          />
        ))}
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-80 animate-pulse rounded-lg border border-[#D5D9D9] bg-white"
          />
        ))}
      </div>
    </div>
  );
}
