"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { StockInTransitArrivalTimeline } from "@/app/(dashboard)/inventory/stock-in-transit/StockInTransitArrivalTimeline";
import { useArrivalLabels } from "@/app/(dashboard)/inventory/stock-in-transit/useArrivalLabels";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useStockInTransitItemArrivals } from "@/hooks/useStockInTransitItemArrivals";
import type { InventoryPreviewQuantityFormatter } from "@/lib/items/inventory-preview-quantity";
import { groupStockInTransitArrivals } from "@/lib/stock-in-transit-arrival-groups";
import type { StockInTransitOrderedUnitTotal } from "@/types/stock-in-transit";

type ItemStockInTransitDialogProps = {
  itemId: string;
  itemCode: string;
  itemName: string;
  baseUnitCode: string;
  companyId: string;
  formatQuantity: InventoryPreviewQuantityFormatter;
  returnFocus: () => void;
  onClose: () => void;
};

export function ItemStockInTransitDialog({
  itemId,
  itemCode,
  itemName,
  baseUnitCode,
  companyId,
  formatQuantity,
  returnFocus,
  onClose,
}: ItemStockInTransitDialogProps) {
  const t = useTranslations("itemsPage");
  const tCommon = useTranslations("common");
  const tTransit = useTranslations("stockInTransitPage");
  const { formatOrderedQuantities } = useArrivalLabels();
  const query = useStockInTransitItemArrivals(itemId, { enabled: true, companyId });
  const pages = query.data?.pages;
  const firstPage = pages?.[0];
  const groups = useMemo(
    () => groupStockInTransitArrivals(pages?.flatMap((page) => page.data) ?? []),
    [pages]
  );
  const shipmentCount = firstPage?.pagination.total ?? 0;
  const baseQuantity = firstPage
    ? Object.values(firstPage.summary.arrivalWindowTotals).reduce(
        (sum, quantity) => sum + quantity,
        0
      )
    : 0;
  const orderedTotals = useMemo(() => {
    const units = new Map<string, StockInTransitOrderedUnitTotal>();
    if (!firstPage) return [];

    for (const totals of Object.values(firstPage.summary.arrivalWindowOrderedUnitTotals)) {
      for (const total of totals) {
        const key = JSON.stringify([total.unitName, total.quantityPerUnit]);
        const current = units.get(key);
        if (current) current.quantity += total.quantity;
        else units.set(key, { ...total });
      }
    }
    return [...units.values()];
  }, [firstPage]);
  const unitName = baseUnitCode || tTransit("baseUnits");

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-w-2xl p-4 sm:p-6"
        hideCloseButton
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocus();
        }}
      >
        <DialogHeader className="text-left">
          <DialogTitle>{t("inTransitCompany")}</DialogTitle>
          <p className="break-words text-sm font-medium">
            {itemCode} · {itemName}
          </p>
          <DialogDescription>{t("inTransitScope")}</DialogDescription>
        </DialogHeader>

        <div aria-busy={query.isFetching}>
          {query.isPending ? (
            <div role="status" className="space-y-3 py-4">
              <span className="sr-only">{tCommon("loading")}</span>
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : shipmentCount > 0 ? (
            <div className="space-y-3">
              <div className="space-y-1 rounded-md bg-muted/50 px-3 py-2 tabular-nums">
                <p className="break-words text-lg font-semibold">
                  {formatOrderedQuantities(orderedTotals)}
                </p>
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {tTransit("inTransitOnLoadLists", {
                    quantity: tTransit("quantityWithUnit", {
                      quantity: formatQuantity.formatBase(baseQuantity),
                      unit: unitName,
                    }),
                    count: shipmentCount,
                  })}
                </p>
              </div>
              <StockInTransitArrivalTimeline groups={groups} unitName={unitName} />
              {query.hasNextPage && !query.isError && (
                <Button
                  className="w-full sm:w-auto"
                  variant="outline"
                  disabled={query.isFetching}
                  onClick={() => void query.fetchNextPage()}
                >
                  {query.isFetchingNextPage ? tTransit("loadingMore") : tTransit("loadMore")}
                </Button>
              )}
            </div>
          ) : !query.isError ? (
            <p role="status" className="py-6 text-sm text-muted-foreground">
              {tTransit("emptyTitle")}
            </p>
          ) : null}

          {query.isError && (
            <div className="space-y-3 py-5">
              <p role="alert" className="text-sm text-destructive">
                {tTransit("loadErrorTitle")}
              </p>
              <Button
                variant="outline"
                disabled={query.isFetching}
                onClick={() =>
                  void (query.isFetchNextPageError ? query.fetchNextPage() : query.refetch())
                }
              >
                {tTransit("retry")}
              </Button>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t pt-3">
          <DialogClose asChild>
            <Button variant="outline">{tCommon("close")}</Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
