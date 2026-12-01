"use client";

import { useTranslations } from "next-intl";
import { InventoryPreviewQuantity } from "@/components/items/InventoryPreviewQuantity";
import { cn } from "@/lib/utils";
import type { InventoryPreviewQuantityFormatter } from "@/lib/items/inventory-preview-quantity";
import type { ItemInventoryRow } from "@/types/item-inventory";
import type { ItemQuantityType } from "@/types/item-quantity-composition";

export type OpenItemQuantityComposition = (
  item: ItemInventoryRow,
  quantityType: ItemQuantityType,
  trigger: HTMLButtonElement
) => void;

type ItemQuantityCompositionTriggerProps = {
  item: ItemInventoryRow;
  quantityType: ItemQuantityType;
  formatPreviewQuantity: InventoryPreviewQuantityFormatter;
  onOpen: OpenItemQuantityComposition;
  quantityClassName?: string;
};

export function ItemQuantityCompositionTrigger({
  item,
  quantityType,
  formatPreviewQuantity,
  onOpen,
  quantityClassName,
}: ItemQuantityCompositionTriggerProps) {
  const t = useTranslations("itemQuantityComposition");
  const baseQuantity = quantityType === "on_hand" ? item.onHand : item.available;
  const labelValues = { item: item.name, quantity: formatPreviewQuantity.formatBase(baseQuantity) };

  return (
    <button
      type="button"
      className="min-h-11 rounded-sm text-inherit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0"
      aria-haspopup="dialog"
      aria-label={
        quantityType === "on_hand" ? t("openOnHand", labelValues) : t("openAvailable", labelValues)
      }
      onClick={(event) => {
        event.stopPropagation();
        onOpen(item, quantityType, event.currentTarget);
      }}
    >
      <InventoryPreviewQuantity
        baseQuantity={baseQuantity}
        previewUnit={item.inventoryPreviewUnit}
        formatPreviewQuantity={formatPreviewQuantity}
      >
        {(quantity) => (
          <span className={cn("underline underline-offset-4", quantityClassName)}>{quantity}</span>
        )}
      </InventoryPreviewQuantity>
    </button>
  );
}
