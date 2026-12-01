"use client";

import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, PlayCircle, CheckCircle, XCircle } from "lucide-react";
import Link from "next/link";
import {
  invalidateTransformationQuantityComposition,
  useTransformationOrder,
} from "@/hooks/useTransformationOrders";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusText } from "@/components/shared/StatusText";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useCurrency } from "@/hooks/useCurrency";
import { transformationOrdersApi } from "@/lib/api/transformation-orders";
import { getApiErrorCode } from "@/lib/api";
import { toast } from "sonner";
import type {
  TransformationOrderCompleteErrorCode,
  TransformationOrderInputApi,
  TransformationOrderOutputApi,
  TransformationOrderStatus,
} from "@/types/transformation-order";
import { INVENTORY_RESERVATIONS_QUERY_KEY } from "@/hooks/queryKeys";

const getStatusLabel = (
  status: TransformationOrderStatus,
  tCommon: ReturnType<typeof useTranslations>
) => {
  switch (status) {
    case "DRAFT":
      return tCommon("draft");
    case "PREPARING":
      return tCommon("preparing");
    case "COMPLETED":
      return tCommon("completed");
    case "CANCELLED":
      return tCommon("cancelled");
    default:
      return status;
  }
};

type Props = {
  params: Promise<{ id: string }>;
};

type ExecuteFormData = {
  inputs: Array<{ id: string; itemName: string; plannedQty: number; actualQty: number }>;
  outputs: Array<{
    id: string;
    itemName: string;
    plannedQty: number;
    actualQty: number;
    wastedQty: number;
    wasteReason: string;
    isScrap: boolean;
    outputOrigin: TransformationOrderOutputApi["output_origin"];
  }>;
};

const transformationOrderCompleteErrorCodes = [
  "TRANSFORMATION_CONTEXT_INVALID",
  "TRANSFORMATION_COMPLETE_FORBIDDEN",
  "TRANSFORMATION_ORDER_UNAVAILABLE",
  "TRANSFORMATION_ORDER_STATUS_CHANGED",
  "TRANSFORMATION_EXECUTION_LINES_INVALID",
  "TRANSFORMATION_EXECUTION_LINES_INCOMPLETE",
  "TRANSFORMATION_EXECUTION_LINES_DUPLICATE",
  "TRANSFORMATION_EXECUTION_QUANTITIES_INVALID",
  "TRANSFORMATION_ORDER_ITEM_UNAVAILABLE",
  "TRANSFORMATION_INPUT_STOCK_INSUFFICIENT",
] as const satisfies readonly TransformationOrderCompleteErrorCode[];

function TransformationOrderContent({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const { formatCurrency } = useCurrency();
  const t = useTranslations("transformation");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const [actionDialog, setActionDialog] = useState<{
    open: boolean;
    action: "prepare" | "cancel" | null;
  }>({ open: false, action: null });
  const [executeDialogOpen, setExecuteDialogOpen] = useState(false);
  const [executeFormData, setExecuteFormData] = useState<ExecuteFormData | null>(null);
  const [executeError, setExecuteError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const { data: orderResponse, isLoading, refetch } = useTransformationOrder(id);
  const order = orderResponse?.data;
  const handleCompleteClick = () => {
    if (!order) return;

    setExecuteError(null);
    // Prepare execute form data with planned quantities as defaults
    const inputs = order.inputs ?? [];
    const outputs = order.outputs ?? [];
    setExecuteFormData({
      inputs: inputs.map((input: TransformationOrderInputApi) => ({
        id: input.id,
        itemName: input.items?.item_name || t("notAvailable"),
        plannedQty: Number(input.planned_quantity) || 0,
        actualQty: Number(input.planned_quantity) || 0,
      })),
      outputs: outputs.map((output: TransformationOrderOutputApi) => ({
        id: output.id,
        itemName: output.items?.item_name || t("notAvailable"),
        plannedQty: Number(output.planned_quantity) || 0,
        actualQty: Number(output.planned_quantity) || 0,
        wastedQty: 0,
        wasteReason: "",
        isScrap: output.is_scrap || false,
        outputOrigin: output.output_origin,
      })),
    });
    setExecuteDialogOpen(true);
  };

  const handleExecuteSubmit = async () => {
    if (!executeFormData || !order) return;

    setExecuteError(null);
    setIsProcessing(true);
    try {
      const executeData = {
        inputs: executeFormData.inputs.map((input) => ({
          inputLineId: input.id,
          consumedQuantity: input.actualQty,
        })),
        outputs: executeFormData.outputs.map((output) => ({
          outputLineId: output.id,
          producedQuantity: output.actualQty,
          wastedQuantity: output.wastedQty || 0,
          wasteReason: output.wasteReason || null,
        })),
      };
      const { data } = await transformationOrdersApi.execute(order.id, executeData);
      void invalidateTransformationQuantityComposition(queryClient, data, "execute");
      await queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      toast.success(t("orderCompleted"));
      setExecuteDialogOpen(false);
      refetch();
    } catch (error) {
      const errorCode = getApiErrorCode(error, transformationOrderCompleteErrorCodes);
      const errorMessages: Record<TransformationOrderCompleteErrorCode, string> = {
        TRANSFORMATION_CONTEXT_INVALID: t("completeOrderBusinessUnitUnavailable"),
        TRANSFORMATION_COMPLETE_FORBIDDEN: t("completeOrderPermissionLost"),
        TRANSFORMATION_ORDER_UNAVAILABLE: t("completeOrderUnavailable"),
        TRANSFORMATION_ORDER_STATUS_CHANGED: t("completeOrderStatusChanged"),
        TRANSFORMATION_EXECUTION_LINES_INVALID: t("completeOrderLinesInvalid"),
        TRANSFORMATION_EXECUTION_LINES_INCOMPLETE: t("completeOrderLinesChanged"),
        TRANSFORMATION_EXECUTION_LINES_DUPLICATE: t("completeOrderLinesDuplicate"),
        TRANSFORMATION_EXECUTION_QUANTITIES_INVALID: t("completeOrderQuantitiesInvalid"),
        TRANSFORMATION_ORDER_ITEM_UNAVAILABLE: t("completeOrderItemUnavailable"),
        TRANSFORMATION_INPUT_STOCK_INSUFFICIENT: t("completeOrderInsufficientStock"),
      };
      setExecuteError(errorCode ? errorMessages[errorCode] : t("failedExecuteTransformation"));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAction = async () => {
    if (!actionDialog.action || !order) return;

    setIsProcessing(true);
    try {
      switch (actionDialog.action) {
        case "prepare":
          await transformationOrdersApi.prepare(order.id);
          toast.success(t("orderPrepared"));
          break;
        case "cancel":
          await transformationOrdersApi.cancel(order.id);
          toast.success(t("orderCancelled"));
          break;
      }
      void invalidateTransformationQuantityComposition(queryClient, order, "reserve");
      await queryClient.invalidateQueries({ queryKey: [INVENTORY_RESERVATIONS_QUERY_KEY] });
      refetch();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t("failedOrderAction");
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
      setActionDialog({ open: false, action: null });
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-muted-foreground">{tCommon("loading")}</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-muted-foreground">
          {t("order")} {t("notFound")}
        </p>
      </div>
    );
  }

  const canPrepare = order.status === "DRAFT";
  const canComplete = order.status === "PREPARING";
  const canCancel = order.status === "DRAFT" || order.status === "PREPARING";

  return (
    <div className="space-y-6">
      {/* Header with Title */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/manufacturing/transformations">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{order.order_code}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("template")}: {order.template?.template_code || t("notAvailable")}
          </p>
        </div>
      </div>

      {/* Status and Key Info Card */}
      <Card className="border-2">
        <CardContent className="pt-6">
          <div className="grid grid-cols-5 gap-6">
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {tCommon("status")}
              </p>
              <StatusText
                tone={
                  order.status === "COMPLETED"
                    ? "green"
                    : order.status === "PREPARING"
                      ? "blue"
                      : order.status === "CANCELLED"
                        ? "red"
                        : "muted"
                }
              >
                {getStatusLabel(order.status, tCommon)}
              </StatusText>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {tCommon("warehouse")}
              </p>
              <p className="text-sm font-semibold">
                {order.source_warehouse?.warehouse_name || t("notAvailable")}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t("orderDate")}
              </p>
              <p className="text-sm font-semibold">
                {new Date(order.order_date).toLocaleDateString(locale)}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t("plannedQuantity")}
              </p>
              <p className="text-sm font-semibold">
                {order.outputs && order.outputs.length > 0
                  ? order.outputs.reduce((sum, output) => sum + output.planned_quantity, 0)
                  : order.planned_quantity}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t("actualQuantity")}
              </p>
              <p className="text-sm font-semibold">
                {"actual_quantity" in order && order.actual_quantity
                  ? order.actual_quantity
                  : t("dash")}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cost Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="pt-6">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">{t("totalInputCost")}</p>
              <p className="text-3xl font-bold tracking-tight">
                {formatCurrency(order.total_input_cost || 0)}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-green-500">
          <CardContent className="pt-6">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">{t("totalOutputCost")}</p>
              <p className="text-3xl font-bold tracking-tight">
                {formatCurrency(order.total_output_cost || 0)}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card
          className={`border-l-4 ${(order.cost_variance || 0) < 0 ? "border-l-red-500" : "border-l-gray-500"}`}
        >
          <CardContent className="pt-6">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">{t("costVariance")}</p>
              <p
                className={`text-3xl font-bold tracking-tight ${
                  (order.cost_variance || 0) < 0 ? "text-red-500" : ""
                }`}
              >
                {formatCurrency(order.cost_variance || 0)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Materials Flow - Two Column Layout */}
      <div className="grid grid-cols-2 gap-6">
        {/* Input Materials */}
        <Card className="border-t-4 border-t-orange-500">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="h-8 w-1 rounded-full bg-orange-500" />
              {t("inputMaterials")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(order.inputs ?? []).map((input) => (
                <div
                  key={input.id}
                  className="rounded-lg border p-4 transition-colors hover:bg-accent/50"
                >
                  <div className="mb-2 flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold">
                        {input.items?.item_code || t("notAvailable")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {input.items?.item_name || t("notAvailable")}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {formatCurrency(input.unit_cost ?? 0)}/unit
                    </Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">{t("planned")}</p>
                      <p className="font-semibold">{input.planned_quantity}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{t("consumed")}</p>
                      <p className="font-semibold text-orange-600">
                        {input.consumed_quantity ?? t("dash")}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{t("totalCost")}</p>
                      <p className="font-semibold">{formatCurrency(input.total_cost ?? 0)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Output Products */}
        <Card className="border-t-4 border-t-green-500">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="h-8 w-1 rounded-full bg-green-500" />
              {t("outputProducts")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(order.outputs ?? []).map((output) => (
                <div
                  key={output.id}
                  className="rounded-lg border p-4 transition-colors hover:bg-accent/50"
                >
                  <div className="mb-2 flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold">
                        {output.items?.item_code || t("notAvailable")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {output.items?.item_name || t("notAvailable")}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {output.output_origin === "planned_additional"
                          ? t("additionalOutput")
                          : t("primaryOutput")}
                      </Badge>
                      {output.is_scrap && (
                        <Badge variant="outline" className="text-xs">
                          {t("scrap")}
                        </Badge>
                      )}
                      <Badge variant="outline" className="text-xs">
                        {formatCurrency(output.allocated_cost_per_unit ?? 0)}/unit
                      </Badge>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">{t("planned")}</p>
                      <p className="font-semibold">{output.planned_quantity}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{t("produced")}</p>
                      <p className="font-semibold text-green-600">
                        {output.produced_quantity ?? t("dash")}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{t("wastedQuantity")}</p>
                      <p className="font-semibold text-orange-600">{output.wasted_quantity ?? 0}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{t("totalCost")}</p>
                      <p className="font-semibold">
                        {formatCurrency(output.total_allocated_cost ?? 0)}
                      </p>
                    </div>
                  </div>
                  {/* Show waste reason if there is waste */}
                  {Number(output.wasted_quantity) > 0 && (
                    <div className="mt-2 border-t pt-2 text-xs">
                      <p className="text-muted-foreground">{t("wasteReason")}:</p>
                      <p className="italic text-orange-600">
                        {output.waste_reason || t("noReasonProvided")}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Footer with Action Buttons */}
      <div className="sticky bottom-0 flex justify-end gap-2 bg-background pb-6 pt-4">
        {canPrepare && (
          <Button onClick={() => setActionDialog({ open: true, action: "prepare" })}>
            <PlayCircle className="mr-2 h-4 w-4" />
            {t("prepare")}
          </Button>
        )}
        {canComplete && (
          <Button onClick={handleCompleteClick}>
            <CheckCircle className="mr-2 h-4 w-4" />
            {t("complete")}
          </Button>
        )}
        {canCancel && (
          <Button
            variant="destructive"
            onClick={() => setActionDialog({ open: true, action: "cancel" })}
          >
            <XCircle className="mr-2 h-4 w-4" />
            {t("cancelOrder")}
          </Button>
        )}
      </div>

      {/* Action Confirmation Dialog (Prepare/Cancel) */}
      <AlertDialog
        open={actionDialog.open}
        onOpenChange={(open) => setActionDialog({ open, action: null })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {actionDialog.action === "prepare" && t("prepareOrder")}
              {actionDialog.action === "cancel" && t("cancelOrder")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {actionDialog.action === "prepare" && t("prepareConfirmation")}
              {actionDialog.action === "cancel" && t("cancelConfirmation")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>
              {actionDialog.action === "cancel" ? tCommon("no") : tCommon("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleAction} disabled={isProcessing}>
              {isProcessing
                ? `${t("preparing")}...`
                : actionDialog.action === "cancel"
                  ? tCommon("yes")
                  : tCommon("confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Execute Transformation Dialog */}
      <AlertDialog
        open={executeDialogOpen}
        onOpenChange={(open) => {
          setExecuteDialogOpen(open);
          if (!open) setExecuteError(null);
        }}
      >
        <AlertDialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("executeTransformation")}</AlertDialogTitle>
            <AlertDialogDescription>{t("enterActualQuantities")}</AlertDialogDescription>
          </AlertDialogHeader>

          {executeFormData && (
            <div className="py-4">
              <div className="space-y-4">
                {executeFormData.outputs.map((output, index) => {
                  const difference = output.actualQty - output.plannedQty;
                  const exceeds = output.actualQty > output.plannedQty;
                  const totalAccounted = output.actualQty + (output.wastedQty || 0);
                  const isValidTotal = totalAccounted === output.plannedQty;
                  const hasVariance = totalAccounted !== output.plannedQty;
                  const hasWaste = (output.wastedQty || 0) > 0;
                  const needsWasteReason =
                    hasWaste && (!output.wasteReason || output.wasteReason.trim() === "");

                  return (
                    <div key={output.id} className="space-y-4 rounded-lg border p-4">
                      {/* Product Header */}
                      <div className="flex items-start justify-between border-b pb-3">
                        <div className="flex-1">
                          <div className="mb-1 flex items-center gap-2">
                            <h4 className="text-base font-semibold">{output.itemName}</h4>
                            {output.isScrap && (
                              <Badge variant="outline" className="text-xs">
                                {t("scrap")}
                              </Badge>
                            )}
                            <Badge variant="secondary" className="text-xs">
                              {output.outputOrigin === "planned_additional"
                                ? t("additionalOutput")
                                : t("primaryOutput")}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {t("planned")}: <span className="font-medium">{output.plannedQty}</span>
                          </p>
                        </div>
                      </div>

                      {/* Actual Produced Section */}
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 items-start gap-4">
                          <div>
                            <label className="mb-2 block text-sm font-medium">
                              {t("actualProduced")}
                            </label>
                            <Input
                              type="text"
                              inputMode="decimal"
                              placeholder={String(output.plannedQty)}
                              value={output.actualQty}
                              onChange={(e) => {
                                const value = e.target.value.replace(/[^0-9.]/g, "");
                                const numValue = parseFloat(value) || 0;
                                // Auto-calculate wasted quantity
                                const plannedQty = Number(output.plannedQty) || 0;
                                const autoWasted = Math.max(0, plannedQty - numValue);
                                setExecuteFormData({
                                  ...executeFormData,
                                  outputs: executeFormData.outputs.map((out, i) =>
                                    i === index
                                      ? { ...out, actualQty: numValue, wastedQty: autoWasted }
                                      : out
                                  ),
                                });
                              }}
                              className={`text-base ${exceeds ? "border-red-500" : ""}`}
                            />
                          </div>
                          {difference !== 0 && (
                            <div className="pt-7">
                              <div
                                className={`text-sm font-medium ${difference > 0 ? "text-red-600" : "text-yellow-600"}`}
                              >
                                {t("difference")}: {difference > 0 ? "+" : ""}
                                {difference}
                              </div>
                              {exceeds && (
                                <p className="mt-1 text-xs text-red-600">{t("exceedsPlanned")}</p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Waste Tracking Section */}
                      <div className="space-y-3 border-t pt-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium">{t("enterWasteDetails")}</p>
                            <Badge variant="secondary" className="text-xs">
                              {t("optional")}
                            </Badge>
                          </div>
                          {hasVariance && (
                            <div
                              className={`text-xs font-medium ${totalAccounted > output.plannedQty ? "text-red-600" : "text-yellow-600"}`}
                            >
                              {totalAccounted > output.plannedQty
                                ? t("totalExceedsPlanned")
                                : t("totalLessThanPlanned")}
                            </div>
                          )}
                        </div>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div>
                            <label className="mb-2 block text-sm font-medium">
                              {t("wastedQuantity")}
                            </label>
                            <Input
                              type="text"
                              inputMode="decimal"
                              placeholder="0"
                              value={output.wastedQty || ""}
                              onChange={(e) => {
                                const value = e.target.value.replace(/[^0-9.]/g, "");
                                const numValue = parseFloat(value) || 0;
                                // Recalculate actual produced to maintain total
                                const plannedQty = Number(output.plannedQty) || 0;
                                const newActual = Math.max(0, plannedQty - numValue);
                                setExecuteFormData({
                                  ...executeFormData,
                                  outputs: executeFormData.outputs.map((out, i) =>
                                    i === index
                                      ? { ...out, wastedQty: numValue, actualQty: newActual }
                                      : out
                                  ),
                                });
                              }}
                              className={hasVariance ? "border-yellow-500" : ""}
                            />
                          </div>
                          <div>
                            <label className="mb-2 block text-sm font-medium">
                              {t("wasteReason")}
                              {hasWaste && <span className="ml-1 text-red-600">*</span>}
                            </label>
                            <Input
                              type="text"
                              placeholder={`${t("wasteReason")}...`}
                              value={output.wasteReason}
                              onChange={(e) => {
                                setExecuteFormData({
                                  ...executeFormData,
                                  outputs: executeFormData.outputs.map((out, i) =>
                                    i === index ? { ...out, wasteReason: e.target.value } : out
                                  ),
                                });
                              }}
                              className={needsWasteReason ? "border-red-500" : ""}
                            />
                            {needsWasteReason && (
                              <p className="mt-1 text-xs text-red-600">
                                {t("wasteReasonRequired")}
                              </p>
                            )}
                          </div>
                        </div>
                        {/* Total Summary */}
                        <div
                          className={`flex items-center justify-between rounded p-2 text-sm ${
                            isValidTotal
                              ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
                              : "bg-yellow-50 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300"
                          }`}
                        >
                          <span className="font-medium">{t("totalAccounted")}:</span>
                          <span className="font-semibold">
                            {output.actualQty} + {output.wastedQty || 0} = {totalAccounted} /{" "}
                            {output.plannedQty}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {executeError && (
            <p
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
            >
              {executeError}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>{tCommon("cancel")}</AlertDialogCancel>
            <Button
              onClick={handleExecuteSubmit}
              disabled={
                isProcessing ||
                executeFormData?.outputs.some((o) => {
                  const totalAccounted = o.actualQty + (o.wastedQty || 0);
                  const hasWaste = (o.wastedQty || 0) > 0;
                  const missingReason = hasWaste && (!o.wasteReason || o.wasteReason.trim() === "");
                  return totalAccounted !== o.plannedQty || missingReason;
                })
              }
            >
              {isProcessing ? `${t("preparing")}...` : t("complete")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function TransformationOrderDetailPage({ params }: Props) {
  const { id } = use(params);
  return <TransformationOrderContent id={id} />;
}
