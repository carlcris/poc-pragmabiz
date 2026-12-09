import { cn } from "@/lib/utils";
import type { ItemInventoryRow } from "@/types/item-inventory";
import type { InventoryPreviewQuantityFormatter } from "@/lib/items/inventory-preview-quantity";

type InventoryPreviewQuantityProps = {
  baseQuantity: number;
  baseUnitCode: ItemInventoryRow["baseUnitCode"];
  previewUnit: ItemInventoryRow["inventoryPreviewUnit"];
  formatPreviewQuantity: InventoryPreviewQuantityFormatter;
  /** Color or emphasis for the base quantity and its unit. */
  baseClassName?: string;
  /** Underlines the base figure, not its unit, when the quantity opens a breakdown. */
  underlineQuantity?: boolean;
};

/**
 * Shows the base quantity with a smaller unit centered beside it on one line, and the
 * nominated equivalent below.
 */
export function InventoryPreviewQuantity({
  baseQuantity,
  baseUnitCode,
  previewUnit,
  formatPreviewQuantity,
  baseClassName,
  underlineQuantity = false,
}: InventoryPreviewQuantityProps) {
  const base = (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap", baseClassName)}>
      <span className={underlineQuantity ? "underline underline-offset-4" : undefined}>
        {formatPreviewQuantity.formatBase(baseQuantity)}
      </span>
      {baseUnitCode ? (
        <span className="text-xs font-semibold leading-none tracking-wide">{baseUnitCode}</span>
      ) : null}
    </span>
  );
  if (!previewUnit || baseQuantity === 0) return base;

  const equivalent = formatPreviewQuantity.formatEquivalent(baseQuantity, previewUnit);
  if (equivalent === null) return base;

  return (
    <>
      {base}
      <span className="mt-1 block break-words text-xs font-normal text-muted-foreground md:whitespace-nowrap">
        {equivalent} {previewUnit.displayLabel}
      </span>
    </>
  );
}
