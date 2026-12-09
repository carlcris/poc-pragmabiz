"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { InventoryItemActionsMenu } from "@/components/items/InventoryItemActionsMenu";
import { InventoryPreviewQuantity } from "@/components/items/InventoryPreviewQuantity";
import {
  ItemStockInTransitQuantity,
  type OpenItemStockInTransit,
} from "@/components/items/ItemStockInTransitQuantity";
import {
  ItemQuantityCompositionTrigger,
  type OpenItemQuantityComposition,
} from "@/components/items/ItemQuantityCompositionTrigger";
import { ItemImage } from "@/components/items/ItemImage";
import type { ItemInventoryRow } from "@/types/item-inventory";
import type { InventoryPreviewQuantityFormatter } from "@/lib/items/inventory-preview-quantity";

type InventoryItemMobileListProps = {
  items: ItemInventoryRow[];
  renderStatus: (status: ItemInventoryRow["status"]) => ReactNode;
  formatPreviewQuantity: InventoryPreviewQuantityFormatter;
  formatTransitQuantity: InventoryPreviewQuantityFormatter;
  onEditItem: (item: ItemInventoryRow) => void;
  onChangeActivation: (item: ItemInventoryRow, trigger: HTMLButtonElement | null) => void;
  onOpenQuantityComposition: OpenItemQuantityComposition;
  onOpenStockInTransit: OpenItemStockInTransit;
  isActivationPending: boolean;
};

/**
 * Phone layout of the inventory items list: one stacked row per item instead of the
 * 1240px table, with every table column kept. Edit and activation live in the row menu.
 */
export function InventoryItemMobileList({
  items,
  renderStatus,
  formatPreviewQuantity,
  formatTransitQuantity,
  onEditItem,
  onChangeActivation,
  onOpenQuantityComposition,
  onOpenStockInTransit,
  isActivationPending,
}: InventoryItemMobileListProps) {
  const t = useTranslations("itemsPage");

  const renderPreviewQuantity = (item: ItemInventoryRow, baseQuantity: number) => (
    <InventoryPreviewQuantity
      baseQuantity={baseQuantity}
      baseUnitCode={item.baseUnitCode}
      previewUnit={item.inventoryPreviewUnit}
      formatPreviewQuantity={formatPreviewQuantity}
    />
  );

  return (
    <ul className="border-t">
      {items.map((item) => (
        <li key={item.id} className="flex flex-col gap-2.5 border-b py-3">
          <div className="flex items-start gap-3">
            <Link
              href={`/inventory/items/${item.id}`}
              className="flex min-w-0 flex-1 items-start gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded border bg-muted">
                <ItemImage
                  src={item.imageUrl}
                  alt={item.name}
                  className="object-cover"
                  sizes="48px"
                />
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="line-clamp-2 text-sm font-semibold text-violet-700 dark:text-violet-300">
                  {item.name}
                </span>
                {item.chineseName ? (
                  <span className="text-sm font-medium text-muted-foreground">
                    {item.chineseName}
                  </span>
                ) : null}
                <span className="text-xs tabular-nums text-muted-foreground">
                  {item.code} · {item.category} · {renderStatus(item.status)}
                </span>
              </span>
            </Link>
            <InventoryItemActionsMenu
              item={item}
              onEditItem={onEditItem}
              onChangeActivation={onChangeActivation}
              isActivationPending={isActivationPending}
            />
          </div>
          <dl className="grid grid-cols-3 gap-2 tabular-nums sm:grid-cols-5">
            <div className="flex flex-col">
              <dt className="text-xs text-muted-foreground">{t("onHand")}</dt>
              <dd className="text-sm font-medium">
                <ItemQuantityCompositionTrigger
                  item={item}
                  quantityType="on_hand"
                  formatPreviewQuantity={formatPreviewQuantity}
                  onOpen={onOpenQuantityComposition}
                />
              </dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-xs text-muted-foreground">{t("allocated")}</dt>
              <dd className="text-sm font-medium">{renderPreviewQuantity(item, item.allocated)}</dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-xs text-muted-foreground">{t("putawayQty")}</dt>
              <dd className="text-sm font-medium">
                {renderPreviewQuantity(item, item.putawayQty)}
              </dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-xs text-muted-foreground">{t("inTransitCompany")}</dt>
              <dd className="text-sm font-medium">
                <ItemStockInTransitQuantity
                  item={item}
                  formatQuantity={formatTransitQuantity}
                  onOpen={onOpenStockInTransit}
                />
              </dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-xs text-muted-foreground">{t("available")}</dt>
              <dd className="text-sm font-bold">
                <ItemQuantityCompositionTrigger
                  item={item}
                  quantityType="available"
                  formatPreviewQuantity={formatPreviewQuantity}
                  onOpen={onOpenQuantityComposition}
                />
              </dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  );
}

export function InventoryItemMobileListSkeleton({ rows }: { rows: number }) {
  return (
    <ul className="border-t" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <li key={index} className="flex flex-col gap-2.5 border-b py-3">
          <div className="flex items-start gap-3">
            <Skeleton className="h-12 w-12 shrink-0 rounded" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
          <Skeleton className="h-28 w-full sm:h-14" />
        </li>
      ))}
    </ul>
  );
}
