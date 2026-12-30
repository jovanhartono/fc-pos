import { useState } from "react";

import { TILE_CLASS } from "@/features/orders/components/order-detail-parts";
import { PhotoLightbox } from "@/features/orders/components/photo-lightbox";
import type { PhotoLightboxItem } from "@/features/orders/components/photo-lightbox";
import {
  handleTileError,
  PHOTO_TILE_SIZE,
  photoTileUrl,
} from "@/features/orders/utils/photo-tile";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

const TILE_BUTTON_CLASS =
  "block overflow-hidden rounded-sm border border-border bg-muted transition-[border-color,box-shadow] hover:border-ring focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50";

// A busy Item can carry twenty-odd photos; one row keeps every Item card the
// same height. Four photos plus the overflow and add tiles fit a 390px card.
const VISIBLE_TILES = { phone: 4, desktop: 5 };

interface PhotoTilesProps {
  images: PhotoLightboxItem[];
  onDelete?: (id: number | string) => Promise<void>;
  tileClassName?: string;
  title: string;
}

export const PhotoTiles = ({
  images,
  onDelete,
  tileClassName = TILE_CLASS,
  title,
}: PhotoTilesProps) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const visibleTiles = useIsMobile(640)
    ? VISIBLE_TILES.phone
    : VISIBLE_TILES.desktop;
  const visible = images.slice(0, visibleTiles);
  const hiddenCount = images.length - visible.length;

  return (
    <>
      {visible.map((image, index) => (
        <button
          aria-label={`Open photo ${index + 1} of ${images.length}`}
          className={cn(tileClassName, TILE_BUTTON_CLASS)}
          key={image.id}
          onClick={() => setLightboxIndex(index)}
          type="button"
        >
          <img
            alt={image.alt}
            className="aspect-square size-full object-cover"
            decoding="async"
            height={PHOTO_TILE_SIZE}
            loading="lazy"
            onError={handleTileError}
            src={photoTileUrl(image.image_url)}
            width={PHOTO_TILE_SIZE}
          />
        </button>
      ))}
      {hiddenCount > 0 ? (
        <button
          aria-label={`Open ${hiddenCount} more photos`}
          className={cn(
            tileClassName,
            TILE_BUTTON_CLASS,
            "grid place-items-center text-body font-medium text-muted-foreground tabular-nums"
          )}
          onClick={() => setLightboxIndex(visibleTiles)}
          type="button"
        >
          +{hiddenCount}
        </button>
      ) : null}
      <PhotoLightbox
        initialIndex={lightboxIndex ?? 0}
        items={images}
        onDelete={onDelete}
        onOpenChange={(open) => {
          if (!open) {
            setLightboxIndex(null);
          }
        }}
        open={lightboxIndex !== null}
        title={title}
      />
    </>
  );
};
