import type { Comparison } from "@/components/comparisons/comparison";
import { cn } from "@/lib/cn";

interface ComparisonPhotosProps {
  "aria-hidden"?: boolean;
  className?: string;
  comparison: Comparison;
  photoClassName?: string;
  sizes: string;
}

export const ComparisonPhotos = ({
  "aria-hidden": isHidden,
  className,
  comparison,
  photoClassName,
  sizes,
}: ComparisonPhotosProps) => (
  <div aria-hidden={isHidden} className={cn("pass", className)}>
    {[
      { layer: "pass-before", photo: comparison.before },
      { layer: "pass-after", photo: comparison.after },
    ].map(({ layer, photo }) => (
      <div className={cn("pass-layer", layer)} key={layer}>
        <img
          alt={photo.alt}
          className={cn("object-contain", photoClassName)}
          decoding="async"
          height={photo.height}
          loading="lazy"
          sizes={sizes}
          src={photo.url}
          srcSet={photo.srcSet}
          width={photo.width}
        />
      </div>
    ))}
  </div>
);
