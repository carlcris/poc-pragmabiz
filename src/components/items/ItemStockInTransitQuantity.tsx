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
      baseUnitCode={item.baseUnitCode}
      previewUnit={item.inventoryPreviewUnit}
      formatPreviewQuantity={formatQuantity}
      underlineQuantity={hasTransit}
    />
  );

  if (!hasTransit) return quantity;

  return (
    <button
      type="button"
      className="min-h-11 rounded-sm text-left text-inherit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0 md:text-right"
      aria-haspopup="dialog"
      aria-label={t("openInTransit", {
        item: item.name,
        quantity:
          `${formatQuantity.formatBase(item.inTransitCompanyQty)} ${item.baseUnitCode}`.trimEnd(),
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
