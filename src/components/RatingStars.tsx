import { Star } from "lucide-react";

export function RatingStars({
  rating,
  count,
  size = "sm",
}: {
  rating: number;
  count?: number;
  size?: "sm" | "md";
}) {
  const iconClass = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  const rounded = Math.round(rating);

  return (
    <div className="inline-flex items-center gap-1">
      <div className="flex items-center" aria-label={`${rating.toFixed(1)} sur 5`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${iconClass} ${
              star <= rounded
                ? "fill-[#FFA41C] text-[#DE7921]"
                : "fill-[#EAEDED] text-[#D5D9D9]"
            }`}
          />
        ))}
      </div>
      {typeof count === "number" && (
        <span className="text-xs font-medium text-[#007185]">({count})</span>
      )}
    </div>
  );
}
