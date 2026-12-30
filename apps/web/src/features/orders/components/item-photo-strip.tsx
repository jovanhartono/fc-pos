import { Add01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { deleteItemPhoto } from "@/features/orders/api";
import {
  ADD_TILE_CLASS,
  STRIP_CLASS,
  TILE_CLASS,
} from "@/features/orders/components/order-detail-parts";
import { PhotoTiles } from "@/features/orders/components/photo-tiles";
import { PhotoUploadDialog } from "@/features/orders/components/photo-upload-dialog";
import { useRefreshOrder } from "@/features/orders/hooks/use-order-mutations";
import type { OrderItem } from "@/features/orders/lib/order-lines";
import { toItemPhoto } from "@/features/orders/utils/photo-tile";
import { itemPhotoUploader } from "@/features/orders/utils/photo-upload";
import { readServerErrorMessage } from "@/lib/server-error";
import { cn } from "@/lib/utils";
import { getCurrentUser } from "@/stores/auth-store";

interface ItemPhotoStripProps {
  orderId: number;
  item: Pick<OrderItem, "id" | "item_code" | "images">;
  isAdmin: boolean;
  photoBlocker?: string;
}

// Item photos (ADR-0019) sit on the Item, not on each line, so the cashier
// sees which shoes still need a photo without opening every OrderService.
export const ItemPhotoStrip = ({
  orderId,
  item,
  isAdmin,
  photoBlocker,
}: ItemPhotoStripProps) => {
  const user = getCurrentUser();
  const refreshOrder = useRefreshOrder();
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const deletePhotoMutation = useMutation({
    mutationFn: (photoId: number) => deleteItemPhoto(orderId, item.id, photoId),
    onSuccess: async () => {
      await refreshOrder();
      toast.success("Photo deleted");
    },
    onError: (error) => {
      toast.error(readServerErrorMessage(error, "Couldn't delete photo"));
    },
  });

  const images = item.images.map((image) => ({
    ...toItemPhoto(image, item.item_code),
    canDelete: isAdmin || image.uploaded_by === user?.id,
  }));

  return (
    <div className={STRIP_CLASS}>
      <PhotoTiles
        images={images}
        onDelete={async (photoId) => {
          await deletePhotoMutation.mutateAsync(Number(photoId));
        }}
        title={`Photos for ${item.item_code}`}
      />
      <button
        aria-label={`Add photo for ${item.item_code}`}
        className={cn(TILE_CLASS, ADD_TILE_CLASS)}
        onClick={() => setIsUploadOpen(true)}
        type="button"
      >
        <HugeiconsIcon icon={Add01Icon} aria-hidden="true" className="size-5" />
      </button>
      {images.length === 0 ? (
        <p className="text-footnote text-muted-foreground">
          {photoBlocker ?? "No photos yet"}
        </p>
      ) : null}
      <PhotoUploadDialog
        badgeLabel={item.item_code}
        onOpenChange={setIsUploadOpen}
        onUploaded={refreshOrder}
        open={isUploadOpen}
        title="Add Item Photo"
        uploader={itemPhotoUploader(orderId, item.id)}
      />
    </div>
  );
};
