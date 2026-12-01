"use client";

import { Fragment, useRef, useState } from "react";
import { useFormatter, useNow, useTimeZone, useTranslations } from "next-intl";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DataTablePagination } from "@/components/shared/DataTablePagination";
import { useItemQuantityComposition } from "@/hooks/useItemQuantityComposition";
import { getApiErrorCode } from "@/lib/api";
import type { InventoryPreviewQuantityFormatter } from "@/lib/items/inventory-preview-quantity";
import { cn } from "@/lib/utils";
import type { ItemInventoryRow } from "@/types/item-inventory";
import type {
  ItemQuantityCompositionRow,
  ItemQuantityType,
} from "@/types/item-quantity-composition";

/** Matches the warehouse dashboard's expiring-batches tones. */
const EXPIRY_URGENT_DAYS = 7;
const EXPIRY_WARNING_DAYS = 30;
const DAY_MS = 86_400_000;

type ItemQuantityCompositionDialogProps = {
  itemId: string;
  itemName: string;
  itemCode: string;
  previewUnit: ItemInventoryRow["inventoryPreviewUnit"];
  businessUnitId: string;
  warehouseId: string | undefined;
  quantityType: ItemQuantityType;
  /** The Items list formatter, so the figure a user opens matches the figures inside. */
  formatQuantity: InventoryPreviewQuantityFormatter;
  trigger: HTMLButtonElement;
  onClose: () => void;
};

/** Whole days from today to a date-only expiration, both read as calendar dates. */
const daysUntil = (expirationDate: string, today: string) =>
  Math.round(
    (Date.parse(`${expirationDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS
  );

export function ItemQuantityCompositionDialog({
  itemId,
  itemName,
  itemCode,
  previewUnit,
  businessUnitId,
  warehouseId,
  quantityType,
  formatQuantity,
  trigger,
  onClose,
}: ItemQuantityCompositionDialogProps) {
  const t = useTranslations("itemQuantityComposition");
  const tCommon = useTranslations("common");
  const tItems = useTranslations("itemsPage");
  const format = useFormatter();
  const timeZone = useTimeZone();
  const now = useNow();
  const [page, setPage] = useState(1);
  const scrollRegion = useRef<HTMLDivElement>(null);
  const query = useItemQuantityComposition({
    itemId,
    businessUnitId,
    warehouseId,
    quantityType,
    page,
  });
  const result = query.isError ? undefined : query.data;
  const pagination = result?.pagination;
  const summary = result?.summary;
  const rows = result?.data ?? [];
  const isAvailable = quantityType === "available";
  const title = isAvailable ? t("availableTitle") : t("onHandTitle");
  const isBalanceMismatch = Boolean(
    getApiErrorCode(query.error, ["INVENTORY_COMPOSITION_MISMATCH"])
  );
  // en-CA formats as YYYY-MM-DD, the same calendar form as expirationDate.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);

  // Shown with a true minus sign so a negative adjustment is not mistaken for a dash.
  const formatSigned = (quantity: number) => {
    const whole = Math.trunc(quantity);
    return whole < 0 ? `−${formatQuantity.formatBase(-whole)}` : formatQuantity.formatBase(whole);
  };
  const formatBaseWithUnit = (quantity: number) =>
    `${formatSigned(quantity)} ${summary?.unitCode ?? ""}`.trim();
  // Whole nominated packs, signed; null below one pack so "0 BOX" never leads a figure.
  const formatPackaging = (quantity: number) => {
    if (!previewUnit || Math.abs(quantity) < previewUnit.qtyPerUnit) return null;
    const packs = formatQuantity.formatEquivalent(Math.abs(quantity), previewUnit);
    if (packs === null) return null;
    return `${quantity < 0 ? "−" : ""}${packs} ${previewUnit.displayLabel}`;
  };
  // Leads with the item's nominated packaging; the base quantity follows as the detail line.
  const renderQuantity = (quantity: number) => {
    const packaging = formatPackaging(quantity);
    if (packaging === null) return formatSigned(quantity);
    return (
      <>
        <span className="whitespace-nowrap">{packaging}</span>
        <span className="block whitespace-nowrap text-xs font-normal text-muted-foreground">
          {formatBaseWithUnit(quantity)}
        </span>
      </>
    );
  };
  // Group totals read as one labelled line, never as another row in the Qty column.
  const renderSubtotal = (label: string, quantity: number) => {
    const packaging = formatPackaging(quantity);
    return (
      <span className="flex shrink-0 flex-wrap items-baseline justify-end gap-x-1.5 font-normal tabular-nums text-muted-foreground">
        <span>{label}</span>
        <span className="whitespace-nowrap font-semibold text-foreground">
          {packaging ?? formatBaseWithUnit(quantity)}
        </span>
        {packaging !== null && (
          <span className="whitespace-nowrap">· {formatBaseWithUnit(quantity)}</span>
        )}
      </span>
    );
  };
  const formatDate = (value: string) => format.dateTime(new Date(value), { dateStyle: "medium" });
  // Expiration is date-only; reading it in UTC keeps it from shifting a day in negative offsets.
  const formatExpiration = (value: string) =>
    format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });

  const expiryStatus = (expirationDate: string) => {
    const days = daysUntil(expirationDate, today);
    if (days < 0) {
      return { label: t("expired"), className: "text-red-700 dark:text-red-400" };
    }
    if (days > EXPIRY_WARNING_DAYS) return null;
    return {
      label: days === 0 ? t("expiresToday") : t("expiresInDays", { count: days }),
      className:
        days <= EXPIRY_URGENT_DAYS
          ? "text-orange-700 dark:text-orange-400"
          : "text-amber-700 dark:text-amber-400",
    };
  };

  const rowLabel = (row: ItemQuantityCompositionRow) => {
    if (row.rowType === "pending_putaway") {
      return { label: t("pendingPutaway"), hint: t("pendingPutawayHint") };
    }
    if (row.rowType === "reservation_adjustment") {
      return { label: t("warehouseReservation"), hint: t("warehouseReservationHint") };
    }
    return { label: row.batchCode ?? t("noBatch"), hint: null };
  };

  // The total leads with whole packs too; below one pack it keeps the base figure.
  const totalPacks =
    summary && previewUnit && Math.abs(summary.totalQuantity) >= previewUnit.qtyPerUnit
      ? formatQuantity.formatEquivalent(Math.abs(summary.totalQuantity), previewUnit)
      : null;

  if (pagination && !query.isPlaceholderData && page > Math.max(1, pagination.totalPages)) {
    setPage(Math.max(1, pagination.totalPages));
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="flex max-w-2xl flex-col overflow-hidden p-4 sm:p-6"
        hideCloseButton
        onCloseAutoFocus={(event) => {
          if (trigger.isConnected) {
            event.preventDefault();
            trigger.focus();
          }
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <DialogHeader className="min-w-0 text-left">
            <DialogTitle>{title}</DialogTitle>
            {/* The short code is what people scan for, so it leads and never wraps away. */}
            <DialogDescription className="text-pretty break-words">
              <span className="whitespace-nowrap font-medium text-foreground">{itemCode}</span>
              {" · "}
              {itemName}
            </DialogDescription>
          </DialogHeader>
          {/* Two lines only: the figure, then one quiet caption naming it. */}
          <div className="flex shrink-0 flex-col gap-1.5 sm:items-end">
            <p className="text-2xl font-semibold tabular-nums leading-none tracking-tight">
              {summary && totalPacks !== null && previewUnit ? (
                <>
                  {summary.totalQuantity < 0 ? "−" : ""}
                  {totalPacks}
                  <span className="ml-1.5 text-sm font-medium tracking-normal text-muted-foreground">
                    {previewUnit.displayLabel}
                  </span>
                </>
              ) : (
                <>
                  {summary ? formatSigned(summary.totalQuantity) : "—"}
                  {summary?.unitCode && (
                    <span className="ml-1.5 text-sm font-medium tracking-normal text-muted-foreground">
                      {summary.unitCode}
                    </span>
                  )}
                </>
              )}
            </p>
            <p className="text-xs tabular-nums text-muted-foreground">
              {isAvailable ? t("totalAvailable") : t("totalOnHand")}
              {summary && totalPacks !== null && ` · ${formatBaseWithUnit(summary.totalQuantity)}`}
            </p>
          </div>
        </div>

        {isAvailable && summary && (
          <p className="rounded-md bg-muted px-3 py-2 text-sm tabular-nums">
            {summary.pendingPutawayQuantity === 0
              ? t("reconciliation", {
                  onHand: formatSigned(summary.onHandQuantity),
                  reserved: formatSigned(summary.reservedQuantity),
                  available: formatSigned(summary.totalQuantity),
                })
              : t("reconciliationWithPutaway", {
                  onHand: formatSigned(summary.onHandQuantity),
                  reserved: formatSigned(summary.reservedQuantity),
                  putaway: formatSigned(summary.pendingPutawayQuantity),
                  available: formatSigned(summary.totalQuantity),
                })}
          </p>
        )}

        {/* One scroll box only: the table region shrinks to the space left on short screens,
            so its last row can never sit under an outer clip. */}
        <div className="flex min-h-0 flex-col" aria-busy={query.isFetching}>
          {query.isPending ? (
            <div role="status" className="space-y-3 py-4">
              <span className="sr-only">{tCommon("loading")}</span>
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : query.isError ? (
            <div className="space-y-3 py-5">
              <p role="alert" className="text-sm text-destructive">
                {isBalanceMismatch ? t("balanceMismatch") : t("loadError")}
              </p>
              <Button variant="outline" onClick={() => void query.refetch()}>
                {tItems("retry")}
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">{t("empty")}</p>
          ) : (
            <div
              ref={scrollRegion}
              className={cn(
                "max-h-96 min-h-0 overflow-auto overscroll-contain rounded-md border transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                query.isPlaceholderData && "opacity-60"
              )}
              role="region"
              aria-label={title}
              tabIndex={0}
            >
              <Table
                className="table-auto text-xs sm:table-fixed sm:text-sm"
                containerClassName="overflow-visible"
              >
                <TableHeader className="sticky top-0 z-10 bg-background">
                  <TableRow>
                    <TableHead scope="col" className="px-2 sm:w-1/3 sm:px-4">
                      {t("locationOrBatch")}
                    </TableHead>
                    <TableHead scope="col" className="w-32 px-2 text-right sm:w-1/4 sm:px-4">
                      {summary?.unitCode && !previewUnit
                        ? t("qtyWithUnit", { unit: summary.unitCode })
                        : t("qty")}
                    </TableHead>
                    {/* Phones fold both dates under the batch code instead of two narrow columns. */}
                    <TableHead scope="col" className="hidden px-2 sm:table-cell sm:px-4">
                      {t("receivedDate")}
                    </TableHead>
                    <TableHead scope="col" className="hidden px-2 sm:table-cell sm:px-4">
                      {t("expirationDate")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row, index) => {
                    const previous = rows[index - 1];
                    const next = rows[index + 1];
                    const newWarehouse = row.warehouseId !== previous?.warehouseId;
                    const newLocation = newWarehouse || row.locationId !== previous?.locationId;
                    const continuesLocation =
                      next !== undefined &&
                      next.warehouseId === row.warehouseId &&
                      next.locationId === row.locationId;
                    // A lone row's subtotal only repeats its own figure, so it is left out.
                    const isRepeatedSubtotal =
                      newLocation && !continuesLocation && row.locationQuantity === row.quantity;
                    const { label, hint } = rowLabel(row);
                    const isBatch = row.rowType === "batch";
                    const isFullyReserved = isAvailable && isBatch && row.quantity === 0;
                    const reserved =
                      isAvailable && row.reservedQuantity !== null && row.reservedQuantity > 0
                        ? row.reservedQuantity
                        : null;
                    const expiry = row.expirationDate ? expiryStatus(row.expirationDate) : null;

                    return (
                      <Fragment key={row.id}>
                        {newWarehouse && (
                          <TableRow className="bg-muted hover:bg-muted">
                            <TableHead
                              colSpan={4}
                              className="h-auto px-2 py-2 text-foreground sm:px-4"
                            >
                              <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                                <span className="break-words font-semibold">
                                  {row.warehouseName}
                                </span>
                                {renderSubtotal(t("warehouseTotal"), row.warehouseQuantity)}
                              </span>
                            </TableHead>
                          </TableRow>
                        )}
                        {newLocation && (
                          // No divider below the heading, so its batches read as one block under it.
                          <TableRow className="border-b-0 hover:bg-transparent">
                            <TableHead
                              colSpan={4}
                              className="h-auto pb-1 pl-4 pr-2 pt-3 text-foreground sm:pl-8 sm:pr-4"
                            >
                              <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                                <span className="break-words font-semibold">
                                  {row.locationId === null
                                    ? t("unassignedLocation")
                                    : (row.locationPath ?? t("unnamedLocation"))}
                                </span>
                                {!isRepeatedSubtotal &&
                                  renderSubtotal(t("locationSubtotal"), row.locationQuantity)}
                              </span>
                            </TableHead>
                          </TableRow>
                        )}
                        <TableRow
                          className={cn(
                            continuesLocation && "border-border/40",
                            isFullyReserved && "text-muted-foreground"
                          )}
                        >
                          <TableCell
                            className={cn(
                              "break-words py-2 pl-6 pr-2 sm:py-1.5 sm:pl-12",
                              !isBatch && "text-muted-foreground"
                            )}
                          >
                            {label}
                            {hint && <span className="block text-xs">{hint}</span>}
                            {(row.receivedAt || row.expirationDate) && (
                              <span className="mt-0.5 block text-xs text-muted-foreground sm:hidden">
                                {row.receivedAt && (
                                  <span className="block">
                                    {t("receivedOn", { date: formatDate(row.receivedAt) })}
                                  </span>
                                )}
                                {row.expirationDate && (
                                  <span className="block">
                                    {t("expiresOn", {
                                      date: formatExpiration(row.expirationDate),
                                    })}
                                    {expiry && (
                                      <span className={cn("font-medium", expiry.className)}>
                                        {" · "}
                                        {expiry.label}
                                      </span>
                                    )}
                                  </span>
                                )}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="break-words px-2 py-2 text-right align-top tabular-nums sm:px-4 sm:py-1.5 sm:align-middle">
                            {renderQuantity(row.quantity)}
                            {reserved !== null && (
                              <span className="block text-xs text-muted-foreground">
                                {t("reservedOnRow", { quantity: formatSigned(reserved) })}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="hidden px-2 py-1.5 sm:table-cell sm:px-4">
                            {row.receivedAt ? formatDate(row.receivedAt) : "—"}
                          </TableCell>
                          <TableCell className="hidden px-2 py-1.5 sm:table-cell sm:px-4">
                            {row.expirationDate ? formatExpiration(row.expirationDate) : "—"}
                            {expiry && (
                              <span className={cn("block text-xs font-medium", expiry.className)}>
                                {expiry.label}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      </Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {pagination && pagination.totalPages > 1 && (
          <fieldset disabled={query.isPlaceholderData} className="shrink-0">
            <DataTablePagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.total}
              pageSize={pagination.limit}
              onPageChange={(nextPage) => {
                scrollRegion.current?.scrollTo(0, 0);
                setPage(nextPage);
              }}
            />
          </fieldset>
        )}
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t pt-3">
          <p className="text-xs text-muted-foreground">
            {pagination && pagination.totalPages > 1 ? t("subtotalsNote") : null}
          </p>
          <DialogClose asChild>
            <Button variant="outline">{tCommon("close")}</Button>
          </DialogClose>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
