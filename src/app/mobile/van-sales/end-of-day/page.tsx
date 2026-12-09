"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { MobileHeader } from "@/components/mobile/MobileHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { MobileAlert } from "@/components/mobile/MobileAlert";
import { MobileConfirmDialog } from "@/components/mobile/MobileConfirmDialog";
import { DataTablePagination } from "@/components/shared/DataTablePagination";
import { useUserVanWarehouse, useVanAdjustmentItems } from "@/hooks/useVanWarehouse";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getTransactionEntryErrorMessage } from "@/lib/transaction-entry-error-message";
import type { VanAdjustmentItemOption } from "@/types/van-item-options";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle,
  AlertCircle,
  Search,
  Minus,
  Plus,
  Save,
  Trash2,
  Package,
  ClipboardList,
} from "lucide-react";
import { format } from "date-fns";

type AdjustmentItem = VanAdjustmentItemOption & {
  countedQty: number;
};

type AdjustmentItemInput = {
  itemId: string;
  currentQty: number;
  adjustedQty: number;
  unitCost: number;
  uomId: string;
  reason: string;
};

type AdjustmentPayload = {
  warehouseId?: string;
  adjustmentType: "physical_count";
  adjustmentDate: string;
  reason: string;
  notes: string | null;
  items: AdjustmentItemInput[];
};

export default function EndOfDayPage() {
  const tCatalog = useTranslations("vanSalesItemPicker");
  const tEntryErrors = useTranslations("transactionEntryErrors");
  const tCommon = useTranslations("common");
  const { data: vanData, isLoading: vanLoading } = useUserVanWarehouse();
  const queryClient = useQueryClient();
  const [adjustmentItems, setAdjustmentItems] = useState<AdjustmentItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [itemPage, setItemPage] = useState(1);
  const debouncedSearch = useDebouncedValue(searchTerm.trim());
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [alertState, setAlertState] = useState<{
    open: boolean;
    title: string;
    description: string;
    variant: "default" | "destructive" | "warning" | "success";
  }>({
    open: false,
    title: "",
    description: "",
    variant: "default",
  });

  const {
    data: inventoryData,
    isLoading: inventoryLoading,
    isError: inventoryError,
    refetch: reloadInventory,
  } = useVanAdjustmentItems(vanData?.vanWarehouseId, debouncedSearch, itemPage);
  const items = inventoryData?.data ?? [];
  const pagination = inventoryData?.pagination;

  useEffect(() => {
    if (pagination?.page === itemPage && itemPage > Math.max(1, pagination.totalPages)) {
      setItemPage(Math.max(1, pagination.totalPages));
    }
  }, [itemPage, pagination]);

  const changeItemSearch = (value: string) => {
    setSearchTerm(value);
    setItemPage(1);
  };

  const createAdjustmentMutation = useMutation({
    mutationFn: async (data: AdjustmentPayload) => {
      const response = await fetch("/api/stock-adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(error?.error || tCatalog("countSaveFailed"), { cause: error });
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["van-inventory"] });
      setAlertState({
        open: true,
        title: "Success",
        description: "End-of-day count saved successfully!",
        variant: "success",
      });
      // Reset form
      setAdjustmentItems([]);
      setReason("");
      setNotes("");
      changeItemSearch("");
    },
    onError: (error: Error) => {
      setAlertState({
        open: true,
        title: tCommon("error"),
        description: getTransactionEntryErrorMessage(error, tEntryErrors) ?? error.message,
        variant: "destructive",
      });
    },
  });

  const addItem = (item: VanAdjustmentItemOption) => {
    setAdjustmentItems((current) =>
      current.some(({ itemId }) => itemId === item.itemId)
        ? current
        : [...current, { ...item, countedQty: item.currentStock }]
    );
    changeItemSearch("");
  };

  const updateCount = (itemId: string, countedQty: number) => {
    setAdjustmentItems(
      adjustmentItems.map((item) => (item.itemId === itemId ? { ...item, countedQty } : item))
    );
  };

  const removeItem = (itemId: string) => {
    setAdjustmentItems(adjustmentItems.filter((item) => item.itemId !== itemId));
  };

  const handleSubmit = () => {
    if (!reason.trim()) {
      setAlertState({
        open: true,
        title: "Validation Error",
        description: "Please provide a reason for the adjustment",
        variant: "warning",
      });
      return;
    }

    if (adjustmentItems.length === 0) {
      setAlertState({
        open: true,
        title: "No Items",
        description: "Please add at least one item to count",
        variant: "warning",
      });
      return;
    }

    const itemsWithDifferences = adjustmentItems.filter(
      (item) => item.countedQty !== item.currentStock
    );

    if (itemsWithDifferences.length === 0) {
      setAlertState({
        open: true,
        title: "No Changes",
        description: "No adjustments needed. All counts match current stock.",
        variant: "warning",
      });
      return;
    }

    setShowConfirm(true);
  };

  const handleConfirmSubmit = () => {
    const itemsToSubmit = adjustmentItems
      .filter((item) => item.countedQty !== item.currentStock)
      .map((item) => ({
        itemId: item.itemId,
        currentQty: item.currentStock,
        adjustedQty: item.countedQty,
        unitCost: item.unitCost,
        uomId: item.uomId,
        reason: reason,
      }));

    if (!vanData?.vanWarehouseId) {
      setAlertState({
        open: true,
        title: "Van Warehouse Required",
        description: "Please select a van warehouse before submitting adjustments.",
        variant: "destructive",
      });
      return;
    }

    createAdjustmentMutation.mutate({
      warehouseId: vanData.vanWarehouseId,
      adjustmentType: "physical_count",
      adjustmentDate: format(new Date(), "yyyy-MM-dd"),
      reason: reason,
      notes: notes || null,
      items: itemsToSubmit,
    });
    setShowConfirm(false);
  };

  const differencesCount = adjustmentItems.filter(
    (item) => item.countedQty !== item.currentStock
  ).length;

  if (!vanLoading && !vanData?.vanWarehouseId) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader title="End-of-Day Count" />
        <div className="p-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              You have not been assigned to a van warehouse. Please contact your supervisor.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <MobileHeader
        title="End-of-Day Count"
        subtitle="Physical inventory count"
        vanName={vanData?.vanWarehouse?.name}
        driverName={vanData?.fullName}
      />

      <div className="space-y-4 p-4">
        {/* Item Search */}
        <Card>
          <CardContent className="pt-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder={tCatalog("search")}
                value={searchTerm}
                onChange={(e) => changeItemSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </CardContent>
        </Card>

        {/* Item List */}
        {inventoryError ? (
          <Alert variant="destructive">
            <AlertDescription className="flex flex-wrap items-center gap-3">
              {tCatalog("loadFailed")}
              <Button variant="outline" size="sm" onClick={() => void reloadInventory()}>
                {tCatalog("retry")}
              </Button>
            </AlertDescription>
          </Alert>
        ) : inventoryLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Skeleton className="h-12 w-12 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                      <Skeleton className="h-8 w-24" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : items.length > 0 ? (
          <div className="space-y-3">
            {items.map((item) => {
              const isInCount = adjustmentItems.some(({ itemId }) => itemId === item.itemId);
              return (
                <Card key={item.itemId}>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto w-full justify-start gap-3 whitespace-normal p-4 text-left"
                    onClick={() => addItem(item)}
                    disabled={isInCount}
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <Package className="text-primary" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-sm font-medium">{item.itemName}</span>
                      <span className="text-xs text-muted-foreground">{item.itemCode}</span>
                      <span className="mt-1 text-xs text-muted-foreground">
                        {tCatalog("stockQuantity", {
                          quantity: item.currentStock,
                          unit: item.uomName,
                        })}
                      </span>
                    </span>
                    {isInCount ? (
                      <span className="text-xs text-muted-foreground">
                        {tCatalog("alreadyInCount")}
                      </span>
                    ) : (
                      <Plus className="text-primary" />
                    )}
                  </Button>
                </Card>
              );
            })}
            {pagination && pagination.totalPages > 1 && (
              <DataTablePagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                pageSize={pagination.limit}
                totalItems={pagination.total}
                onPageChange={setItemPage}
              />
            )}
          </div>
        ) : null}

        {/* Count List */}
        {adjustmentItems.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">
                  Count List ({adjustmentItems.length} items)
                </CardTitle>
                <ClipboardList className="h-5 w-5 text-gray-400" />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {adjustmentItems.map((item) => {
                const difference = item.countedQty - item.currentStock;
                const hasDifference = difference !== 0;

                return (
                  <div
                    key={item.itemId}
                    className={`flex items-center gap-3 rounded-lg p-3 ${
                      hasDifference ? "border-2 border-orange-500 bg-orange-50" : "bg-gray-50"
                    }`}
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium">{item.itemName}</p>
                      <p className="text-xs text-gray-500">
                        System: {item.currentStock} {item.uomName}
                      </p>
                      {hasDifference && (
                        <p
                          className={`mt-1 text-xs font-semibold ${
                            difference > 0 ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {difference > 0 ? "+" : ""}
                          {difference} {item.uomName}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 w-8 p-0"
                        onClick={() => updateCount(item.itemId, Math.max(0, item.countedQty - 1))}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <Input
                        type="number"
                        min="0"
                        value={item.countedQty}
                        onChange={(e) => updateCount(item.itemId, parseFloat(e.target.value) || 0)}
                        className="h-8 w-16 p-0 text-center font-bold"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 w-8 p-0"
                        onClick={() => updateCount(item.itemId, item.countedQty + 1)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-red-500"
                        onClick={() => removeItem(item.itemId)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}

              {/* Adjustment Details */}
              <div className="space-y-3 border-t pt-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Reason <span className="text-red-500">*</span>
                  </label>
                  <Input
                    placeholder="e.g., End of day physical count"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Notes (Optional)
                  </label>
                  <Textarea
                    placeholder="Additional notes..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                  />
                </div>
              </div>

              {/* Summary */}
              <div className="space-y-2 border-t pt-3">
                <div className="flex justify-between text-sm">
                  <span>Total Items</span>
                  <span className="font-semibold">{adjustmentItems.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>With Differences</span>
                  <span className="font-semibold text-orange-600">{differencesCount}</span>
                </div>
              </div>

              {/* Save Button */}
              <Button
                className="w-full"
                size="lg"
                onClick={handleSubmit}
                disabled={createAdjustmentMutation.isPending}
              >
                <Save className="mr-2 h-5 w-5" />
                {createAdjustmentMutation.isPending ? "Saving..." : "Save Count"}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {adjustmentItems.length === 0 &&
          items.length === 0 &&
          !inventoryLoading &&
          !inventoryError && (
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-3 text-center">
                  <CheckCircle className="mx-auto h-16 w-16 text-gray-300" />
                  <h3 className="text-lg font-semibold text-gray-700">{tCatalog("empty")}</h3>
                  <p className="text-sm text-gray-500">
                    {tCatalog(searchTerm ? "noMatches" : "noCountableItems")}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
      </div>

      {/* Confirm Dialog */}
      <MobileConfirmDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        title="Confirm Count"
        description={`Save end-of-day count with ${differencesCount} adjustment(s)?`}
        confirmText="Confirm"
        cancelText="Cancel"
        onConfirm={handleConfirmSubmit}
        variant="default"
        isLoading={createAdjustmentMutation.isPending}
      />

      {/* Alert */}
      <MobileAlert
        open={alertState.open}
        onOpenChange={(open) => setAlertState({ ...alertState, open })}
        title={alertState.title}
        description={alertState.description}
        variant={alertState.variant}
        duration={alertState.variant === "success" ? 5000 : 4000}
      />
    </div>
  );
}
