import type { Comparison } from "@/components/comparisons/comparison";
import { cn } from "@/lib/cn";

interface ComparisonPhotosProps {
  className?: string;
  comparison: Comparison;
  isFirstScreen?: boolean;
  sizes: string;
}

export const ComparisonPhotos = ({
  className,
  comparison,
  isFirstScreen = false,
  sizes,
}: ComparisonPhotosProps) => (
  <div className={cn("pass", className)}>
    {[
      { layer: "pass-before", photo: comparison.before },
      { layer: "pass-after", photo: comparison.after },
    ].map(({ layer, photo }) => (
      <div className={cn("pass-layer", layer)} key={layer}>
        <img
          alt={photo.alt}
          className="object-contain"
          decoding="async"
          fetchPriority={isFirstScreen ? "high" : undefined}
          height={photo.height}
          loading={isFirstScreen ? undefined : "lazy"}
          sizes={sizes}
          src={photo.url}
          srcSet={photo.srcSet}
          width={photo.width}
        />
      </div>
    ))}
  </div>
);
