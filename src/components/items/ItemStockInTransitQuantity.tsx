import { useTranslations } from "next-intl";
import { InventoryPreviewQuantity } from "@/components/items/InventoryPreviewQuantity";
import type { InventoryPreviewQuantityFormatter } from "@/lib/items/inventory-preview-quantity";
import type { ItemInventoryRow } from "@/types/item-inventory";

export type OpenItemStockInTransit = (item: ItemInventoryRow, trigger: HTMLButtonElement) => void;

type ItemStockInTransitQuantityProps = {
  item: ItemInventoryRow;
  formatQuantity: InventoryPreviewQuantityFormatter;
  onOpen: OpenItemStockInTransit;
};

export function ItemStockInTransitQuantity({
  item,
  formatQuantity,
  onOpen,
}: ItemStockInTransitQuantityProps) {
  const t = useTranslations("itemsPage");
  const hasTransit = item.inTransitCompanyQty > 0;
  const quantity = (
    <InventoryPreviewQuantity
      baseQuantity={item.inTransitCompanyQty}
      previewUnit={item.inventoryPreviewUnit}
      formatPreviewQuantity={formatQuantity}
    >
      {(value) => (
        <span className={hasTransit ? "underline underline-offset-4" : undefined}>{value}</span>
      )}
    </InventoryPreviewQuantity>
  );

  if (!hasTransit) return quantity;

  return (
    <button
      type="button"
      className="min-h-11 rounded-sm text-inherit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0"
      aria-haspopup="dialog"
      aria-label={t("openInTransit", {
        item: item.name,
        quantity: formatQuantity.formatBase(item.inTransitCompanyQty),
      })}
      onClick={(event) => {
        event.stopPropagation();
        onOpen(item, event.currentTarget);
      }}
    >
      {quantity}
    </button>
  );
}
