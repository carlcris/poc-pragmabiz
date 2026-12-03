"use client";

import {
  REPORT_PREVIEW_GRID_CLASS_NAME,
  REPORT_PREVIEW_SETTINGS_CLASS_NAME,
  REPORT_PREVIEW_ACTIONS_CLASS_NAME,
  REPORT_PREVIEW_CONTENT_CLASS_NAME,
  REPORT_PREVIEW_FIELDS_CLASS_NAME,
} from "./report-preview-layout";
import { ExpiredBatchesReportPreview } from "./ExpiredBatchesReportPreview";
import { InventoryBoxCountReportPreview } from "./InventoryBoxCountReportPreview";
import { ReportItemSelect } from "./ReportItemSelect";
import { ReportItemMultiSelect } from "./ReportItemMultiSelect";
import { ReportLocationMultiSelect } from "./ReportLocationMultiSelect";
import type { StockAgingAgeBucket, StockAgingGroupBy } from "@/types/stock-aging-report";
import type { ReportItemOption } from "@/types/report-item-options";
import type { ReportLocationOption } from "@/types/report-location-options";

import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { useLocale, useTranslations } from "next-intl";
import { defaultLocale, isLocale } from "@/lib/i18n";
import { Download, Eye, Loader2, Printer } from "lucide-react";
import { AsyncSearchCombobox } from "@/components/shared/AsyncSearchCombobox";
import { WarehouseSelect } from "@/components/warehouses/WarehouseSelect";
import { useCustomers, useCustomerLedger } from "@/hooks/useCustomers";
import { useCurrency } from "@/hooks/useCurrency";
import { ItemCategorySelect } from "@/components/items/ItemCategorySelect";
import type { ItemCategory } from "@/types/item-category";
import { renderItemLocationReportPdf } from "@/lib/reports/item-location-report-pdf";
import {
  isItemLocationReportGroupBy,
  type ItemLocationReportGroupBy,
} from "@/lib/reports/item-location-report-groups";
import { getNamedPdfPreviewUrl } from "@/lib/reports/named-pdf-preview-url";
import { useItemLocationBatchReport } from "@/hooks/useItemLocationBatchReport";
import { useItems } from "@/hooks/useItems";
import {
  useAccountsReceivableAgingReport,
  type AccountsReceivableAgingBucket,
} from "@/hooks/useAccountsReceivableAgingReport";
import {
  usePickingEfficiencyReport,
  type PickingEfficiencyFilters,
} from "@/hooks/usePickingEfficiencyReport";
import {
  useProductMovementReport,
  type ProductMovementReportType,
} from "@/hooks/useProductMovementReport";
import {
  useInventoryReport,
  type InventoryReportSortBy,
  type InventoryStockStatus,
} from "@/hooks/useInventoryReport";
import {
  useStockMovement,
  useStockValuation,
  type StockMovementFilters,
  type StockValuationFilters,
} from "@/hooks/useStockReports";
import { useShipmentsReport, type ShipmentStageFilter } from "@/hooks/useShipmentsReport";
import { useStockAgingReport, StockAgingReportError } from "@/hooks/useStockAgingReport";
import { useSuppliers } from "@/hooks/useSuppliers";
import { useTransformationEfficiencyReport } from "@/hooks/useTransformationEfficiencyReport";
import { useTransformationTemplates } from "@/hooks/useTransformationTemplates";
import { useUsers } from "@/hooks/useUsers";
import { useWarehouses } from "@/hooks/useWarehouses";
import type { LookupWarehouseOption } from "@/hooks/useLookups";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Customer, CustomerLedgerSourceType } from "@/types/customer";
import { DeliveryPerformanceReportPreview } from "@/components/reports/DeliveryPerformanceReportPreview";
import {
  PDF_REPORT_ROW_LIMIT,
  ReportPreviewFrame as PreviewFrame,
  useReportPdfPreviewState as usePdfPreviewState,
} from "@/components/reports/ReportPreviewFrame";

type SupportedReportPreviewType =
  | "inventory"
  | "inventory-box-count"
  | "stock-aging"
  | "expired-batches"
  | "shipments"
  | "stock"
  | "item-location-batch"
  | "delivery-performance"
  | "picking-efficiency"
  | "transformation-efficiency"
  | "customer-ledger"
  | "accounts-receivable-aging"
  | "fast-moving-products"
  | "slow-moving-products";

type ReportPreviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportName: string;
  reportType: SupportedReportPreviewType | null;
};

type ReportPreviewPanelProps = {
  open: boolean;
  reportName: string;
  onPreviewStateChange: (state: {
    url: string | null;
    isGenerating: boolean;
    fileName: string;
  }) => void;
};

function printPdfPreview(url: string | null) {
  if (!url) return;
  const printWindow = window.open(url, "_blank");
  if (!printWindow) return;
  printWindow.onload = () => {
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };
}

function downloadPdfPreview(url: string | null, fileName: string) {
  if (!url) return;
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function InventoryReportPreview({
  open,
  reportName,
  onPreviewStateChange,
}: {
  open: boolean;
  reportName: string;
  onPreviewStateChange: ReportPreviewPanelProps["onPreviewStateChange"];
}) {
  const tReports = useTranslations("reportsPage");
  const t = useTranslations("inventoryReportPage");
  const locale = useLocale();
  const [selectedItem, setSelectedItem] = useState<ReportItemOption | null>(null);
  const [warehouseId, setWarehouseId] = useState("");
  const [selectedWarehouse, setSelectedWarehouse] = useState<LookupWarehouseOption | null>(null);
  const [category, setCategory] = useState("all");
  const [stockStatus, setStockStatus] = useState<InventoryStockStatus>("all");
  const { previewUrl, isGeneratingPreview, setIsGeneratingPreview, replacePreviewUrl } =
    usePdfPreviewState(open);
  const selectedWarehouseLabel = selectedWarehouse
    ? selectedWarehouse.code
      ? `${selectedWarehouse.code} - ${selectedWarehouse.name}`
      : selectedWarehouse.name
    : t("allWarehouses");
  // The item picker filters by an exact id, so the report never receives a
  // prose search term from this preview.
  const itemId = selectedItem?.id;

  const reportQuery = useInventoryReport({
    enabled: false,
    page: 1,
    limit: PDF_REPORT_ROW_LIMIT,
    exportMode: "pdf",
    itemId,
    warehouseId: warehouseId || undefined,
    category: category === "all" ? undefined : category,
    stockStatus,
    sortBy: "updated_at" satisfies InventoryReportSortBy,
    sortOrder: "desc",
  });

  useEffect(() => {
    replacePreviewUrl(null);
  }, [itemId, warehouseId, category, stockStatus, replacePreviewUrl]);

  useEffect(() => {
    onPreviewStateChange({
      url: previewUrl,
      isGenerating: isGeneratingPreview,
      fileName: `inventory-report-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  }, [isGeneratingPreview, onPreviewStateChange, previewUrl]);

  const formatNumber = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(Number.isFinite(value) ? value : 0);

  const handlePreview = async () => {
    setIsGeneratingPreview(true);
    try {
      const { data } = await reportQuery.refetch();
      if (!data) return;

      const [{ pdf }, { InventoryReportPDF }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/reports/InventoryReportPDF"),
      ]);

      const blob = await pdf(
        <InventoryReportPDF
          title={t("title")}
          subtitle={t("subtitle")}
          generatedAtLabel={t("generatedAt")}
          warehouseValueLabel={`${t("warehouse")}: ${selectedWarehouseLabel}`}
          itemLabel={t("item")}
          categoryLabel={t("category")}
          qtyOnHandLabel={t("qtyOnHand")}
          qtyReservedLabel={t("qtyReserved")}
          qtyAvailableLabel={t("qtyAvailable")}
          statusLabel={t("status")}
          unitCostLabel={t("unitCost")}
          stockValueLabel={t("stockValue")}
          noValueLabel={t("noValue")}
          pageSummary={t("pageOfTotal", {
            page: formatNumber(data.pagination.page),
            totalPages: formatNumber(data.pagination.totalPages),
            total: formatNumber(data.pagination.total),
          })}
          statusLabels={{
            all: t("allStatuses"),
            on_hand: t("on_hand"),
            available: t("available"),
            allocated: t("allocated"),
            zero: t("zero"),
          }}
          rows={data.data}
        />
      ).toBlob();

      replacePreviewUrl(URL.createObjectURL(blob));
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  return (
    <div className={REPORT_PREVIEW_GRID_CLASS_NAME}>
      <div className={REPORT_PREVIEW_SETTINGS_CLASS_NAME}>
        <div className="space-y-1">
          <h3 className="font-semibold">{tReports("reportSettings")}</h3>
        </div>
        <div className={REPORT_PREVIEW_FIELDS_CLASS_NAME}>
          <div className="space-y-2">
            <label htmlFor="inventory-report-item" className="text-sm font-medium">
              {t("item")}
            </label>
            <ReportItemSelect
              id="inventory-report-item"
              value={selectedItem}
              onValueChange={setSelectedItem}
              enabled={open}
              disabled={isGeneratingPreview}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("warehouse")}</label>
            <WarehouseSelect
              value={warehouseId}
              onValueChange={setWarehouseId}
              onOptionChange={setSelectedWarehouse}
              scope="current_business_unit"
              allowAll
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("category")}</label>
            <ItemCategorySelect
              value={category}
              onValueChange={setCategory}
              valueField="name"
              allowAll
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("status")}</label>
            <Select
              value={stockStatus}
              onValueChange={(value) => setStockStatus(value as InventoryStockStatus)}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("allStatuses")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allStatuses")}</SelectItem>
                <SelectItem value="on_hand">{t("on_hand")}</SelectItem>
                <SelectItem value="available">{t("available")}</SelectItem>
                <SelectItem value="allocated">{t("allocated")}</SelectItem>
                <SelectItem value="zero">{t("zero")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className={REPORT_PREVIEW_ACTIONS_CLASS_NAME}>
          <Button
            className="w-full"
            onClick={handlePreview}
            disabled={reportQuery.isFetching || isGeneratingPreview}
          >
            {isGeneratingPreview ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Eye className="mr-2 h-4 w-4" />
            )}
            {tReports("preview")}
          </Button>
        </div>
      </div>

      <div className={REPORT_PREVIEW_CONTENT_CLASS_NAME}>
        <PreviewFrame
          url={previewUrl}
          isGenerating={isGeneratingPreview}
          emptyLabel={tReports("previewPlaceholder")}
          loadingLabel={tReports("generatingPreview")}
          title={tReports("previewFrameTitle", { report: reportName })}
        />
      </div>
    </div>
  );
}

function StockAgingReportPreview({
  open,
  reportName,
  onPreviewStateChange,
}: {
  open: boolean;
  reportName: string;
  onPreviewStateChange: ReportPreviewPanelProps["onPreviewStateChange"];
}) {
  const tReports = useTranslations("reportsPage");
  const t = useTranslations("stockAgingReportPage");
  const [groupBy, setGroupBy] = useState<StockAgingGroupBy>("item");
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<ReportItemOption | null>(null);
  const [category, setCategory] = useState("all");
  const [ageBucket, setAgeBucket] = useState<StockAgingAgeBucket>("90_plus");
  const { previewUrl, isGeneratingPreview, setIsGeneratingPreview, replacePreviewUrl } =
    usePdfPreviewState(open);
  // The item picker filters by an exact id, so the report never receives a
  // prose search term from this preview.
  const itemId = selectedItem?.id;

  const reportQuery = useStockAgingReport({
    enabled: false,
    exportMode: "pdf",
    groupBy,
    itemId,
    category: category === "all" ? undefined : category,
    ageBucket,
  });

  useEffect(() => {
    replacePreviewUrl(null);
    setPreviewError(null);
  }, [itemId, category, ageBucket, groupBy, replacePreviewUrl]);

  useEffect(() => {
    onPreviewStateChange({
      url: previewUrl,
      isGenerating: isGeneratingPreview,
      fileName: `stock-aging-report-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  }, [isGeneratingPreview, onPreviewStateChange, previewUrl]);

  const handlePreview = async () => {
    setIsGeneratingPreview(true);
    setPreviewError(null);
    replacePreviewUrl(null);
    try {
      const [{ data, error }, { pdf }, { StockAgingReportPDF }] = await Promise.all([
        reportQuery.refetch(),
        import("@react-pdf/renderer"),
        import("@/components/reports/StockAgingReportPDF"),
      ]);
      if (error) throw error;
      if (!data) throw new Error("Missing stock aging response");

      const previewGroups = data.groups.map((group) => ({
        ...group,
        rows: data.data.slice(group.startIndex, group.startIndex + group.rowCount),
      }));

      const blob = await pdf(
        <StockAgingReportPDF
          title={t("title")}
          subtitle={t("subtitle")}
          generatedAtLabel={t("generatedAt")}
          warehouseLocationLabel={t("warehouseLocation")}
          detailLabel={groupBy === "batch" ? t("item") : t("batch")}
          groupBy={groupBy}
          ageDaysLabel={t("ageDays")}
          ageDurationLabel={(years, months, days) =>
            t("ageDuration", { years, months, days }).trim() || t("ageZero")
          }
          qtyOnHandLabel={t("qtyOnHand")}
          qtyReservedLabel={t("qtyReserved")}
          qtyAvailableLabel={t("qtyAvailable")}
          stockValueLabel={t("stockValue")}
          subtotalLabel={groupBy === "batch" ? t("batchSubtotal") : t("itemSubtotal")}
          oldestAgeLabel={(value) => t("oldestAgeValue", { value })}
          rowCountLabel={(count) => t("stockRowsCount", { count })}
          noValueLabel={t("noValue")}
          groups={previewGroups}
          pageLabel={(page, totalPages) =>
            t("pageOfTotal", { page, totalPages, total: data.pagination.total })
          }
        />
      ).toBlob();

      replacePreviewUrl(URL.createObjectURL(blob));
    } catch (error) {
      setPreviewError(
        error instanceof StockAgingReportError && error.status === 413
          ? t("reportTooLarge")
          : t("loadError")
      );
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  return (
    <div className={REPORT_PREVIEW_GRID_CLASS_NAME}>
      <div className={REPORT_PREVIEW_SETTINGS_CLASS_NAME}>
        <div className="space-y-1">
          <h3 className="font-semibold">{tReports("reportSettings")}</h3>
        </div>
        <div className={REPORT_PREVIEW_FIELDS_CLASS_NAME}>
          <div className="space-y-2">
            <label htmlFor="stock-aging-group-by" className="text-sm font-medium">
              {t("groupBy")}
            </label>
            <Select
              value={groupBy}
              onValueChange={(value) => {
                if (value === "item" || value === "batch") setGroupBy(value);
              }}
              disabled={isGeneratingPreview}
            >
              <SelectTrigger id="stock-aging-group-by">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="item">{t("item")}</SelectItem>
                <SelectItem value="batch">{t("batch")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label htmlFor="stock-aging-item" className="text-sm font-medium">
              {t("item")}
            </label>
            <ReportItemSelect
              id="stock-aging-item"
              value={selectedItem}
              onValueChange={setSelectedItem}
              enabled={open}
              disabled={isGeneratingPreview}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("category")}</label>
            <ItemCategorySelect
              value={category}
              onValueChange={setCategory}
              valueField="name"
              allowAll
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("ageBucket")}</label>
            <Select
              value={ageBucket}
              onValueChange={(value) => setAgeBucket(value as StockAgingAgeBucket)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="90_plus">{t("bucket90Plus")}</SelectItem>
                <SelectItem value="all">{t("allAges")}</SelectItem>
                <SelectItem value="0_30">{t("bucket0to30")}</SelectItem>
                <SelectItem value="31_60">{t("bucket31to60")}</SelectItem>
                <SelectItem value="61_90">{t("bucket61to90")}</SelectItem>
                <SelectItem value="91_180">{t("bucket91to180")}</SelectItem>
                <SelectItem value="181_plus">{t("bucket181Plus")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className={REPORT_PREVIEW_ACTIONS_CLASS_NAME}>
          <Button
            className="w-full"
            onClick={handlePreview}
            disabled={reportQuery.isFetching || isGeneratingPreview}
          >
            {isGeneratingPreview ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Eye className="mr-2 h-4 w-4" />
            )}
            {tReports("preview")}
          </Button>
        </div>
      </div>

      <div className={REPORT_PREVIEW_CONTENT_CLASS_NAME}>
        {previewError && (
          <p role="alert" className="text-sm text-destructive">
            {previewError}
          </p>
        )}
        <PreviewFrame
          url={previewUrl}
          isGenerating={isGeneratingPreview}
          emptyLabel={tReports("previewPlaceholder")}
          loadingLabel={tReports("generatingPreview")}
          title={tReports("previewFrameTitle", { report: reportName })}
        />
      </div>
    </div>
  );
}

function ShipmentsReportPreview({
  open,
  reportName,
  onPreviewStateChange,
}: {
  open: boolean;
  reportName: string;
  onPreviewStateChange: ReportPreviewPanelProps["onPreviewStateChange"];
}) {
  const tReports = useTranslations("reportsPage");
  const t = useTranslations("shipmentsReportPage");
  const locale = useLocale();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [supplierId, setSupplierId] = useState("all");
  const [shipmentStage, setShipmentStage] = useState<ShipmentStageFilter>("all");
  const { data: suppliersData } = useSuppliers({ page: 1, limit: 50 });
  const suppliers = suppliersData?.data || [];
  const { previewUrl, isGeneratingPreview, setIsGeneratingPreview, replacePreviewUrl } =
    usePdfPreviewState(open);

  const reportQuery = useShipmentsReport({
    enabled: false,
    page: 1,
    limit: 50,
    search: search || undefined,
    supplierId: supplierId === "all" ? undefined : supplierId,
    shipmentStage,
  });

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [searchInput]);

  useEffect(() => {
    replacePreviewUrl(null);
  }, [search, supplierId, shipmentStage, replacePreviewUrl]);

  useEffect(() => {
    onPreviewStateChange({
      url: previewUrl,
      isGenerating: isGeneratingPreview,
      fileName: `shipments-report-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  }, [isGeneratingPreview, onPreviewStateChange, previewUrl]);

  const formatNumber = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(Number.isFinite(value) ? value : 0);

  const handlePreview = async () => {
    setIsGeneratingPreview(true);
    try {
      const { data } = await reportQuery.refetch();
      if (!data) return;

      const [{ pdf }, { ShipmentsReportPDF }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/reports/ShipmentsReportPDF"),
      ]);

      const blob = await pdf(
        <ShipmentsReportPDF
          title={t("title")}
          subtitle={t("subtitle")}
          generatedAtLabel={t("generatedAt")}
          loadListLabel={t("loadList")}
          supplierLabel={t("supplier")}
          containerSealLabel={t("containerSeal")}
          shipmentStageLabel={t("shipmentStage")}
          etaLabel={t("eta")}
          actualArrivalLabel={t("actualArrival")}
          quantityLabel={t("quantity")}
          valueLabel={t("value")}
          noValueLabel={t("noValue")}
          loadingLabel={t("incoming")}
          inTransitLabel={t("inTransit")}
          arrivedLabel={t("arrived")}
          pageSummary={t("pageOfTotal", {
            page: formatNumber(data.pagination.page),
            totalPages: formatNumber(data.pagination.totalPages),
            total: formatNumber(data.pagination.total),
          })}
          rows={data.data}
        />
      ).toBlob();

      replacePreviewUrl(URL.createObjectURL(blob));
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  return (
    <div className={REPORT_PREVIEW_GRID_CLASS_NAME}>
      <div className={REPORT_PREVIEW_SETTINGS_CLASS_NAME}>
        <div className="space-y-1">
          <h3 className="font-semibold">{tReports("reportSettings")}</h3>
        </div>
        <div className={REPORT_PREVIEW_FIELDS_CLASS_NAME}>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("search")}</label>
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t("searchPlaceholder")}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("supplier")}</label>
            <Select value={supplierId} onValueChange={setSupplierId}>
              <SelectTrigger>
                <SelectValue placeholder={t("allSuppliers")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allSuppliers")}</SelectItem>
                {suppliers.map((supplier) => (
                  <SelectItem key={supplier.id} value={supplier.id}>
                    {supplier.code} - {supplier.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("shipmentStage")}</label>
            <Select
              value={shipmentStage}
              onValueChange={(value) => setShipmentStage(value as ShipmentStageFilter)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allStages")}</SelectItem>
                <SelectItem value="incoming">{t("incoming")}</SelectItem>
                <SelectItem value="in_transit">{t("inTransit")}</SelectItem>
                <SelectItem value="arrived">{t("arrived")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className={REPORT_PREVIEW_ACTIONS_CLASS_NAME}>
          <Button
            className="w-full"
            onClick={handlePreview}
            disabled={reportQuery.isFetching || isGeneratingPreview}
          >
            {isGeneratingPreview ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Eye className="mr-2 h-4 w-4" />
            )}
            {tReports("preview")}
          </Button>
        </div>
      </div>

      <div className={REPORT_PREVIEW_CONTENT_CLASS_NAME}>
        <PreviewFrame
          url={previewUrl}
          isGenerating={isGeneratingPreview}
          emptyLabel={tReports("previewPlaceholder")}
          loadingLabel={tReports("generatingPreview")}
          title={tReports("previewFrameTitle", { report: reportName })}
        />
      </div>
    </div>
  );
}

function ProductMovementReportPreview({
  open,
  reportName,
  movementType,
  onPreviewStateChange,
}: {
  open: boolean;
  reportName: string;
  movementType: ProductMovementReportType;
  onPreviewStateChange: ReportPreviewPanelProps["onPreviewStateChange"];
}) {
  const tReports = useTranslations("reportsPage");
  const t = useTranslations("productMovementReportsPage");
  const tItemSelect = useTranslations("inventoryItemSelect");
  const locale = useLocale();
  const { formatCurrency } = useCurrency();
  const [selectedItem, setSelectedItem] = useState<ReportItemOption | null>(null);
  const [dateFrom, setDateFrom] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [dateTo, setDateTo] = useState(new Date().toISOString().slice(0, 10));
  const [categoryId, setCategoryId] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory | null>(null);
  const { previewUrl, isGeneratingPreview, setIsGeneratingPreview, replacePreviewUrl } =
    usePdfPreviewState(open);
  // The item picker filters by an exact id, so the report never receives a
  // prose search term from this preview.
  const itemId = selectedItem?.id;

  const reportQuery = useProductMovementReport({
    enabled: false,
    movementType,
    page: 1,
    limit: 50,
    dateFrom,
    dateTo,
    categoryId: categoryId === "all" ? undefined : categoryId,
    itemId,
  });

  useEffect(() => {
    replacePreviewUrl(null);
  }, [categoryId, dateFrom, dateTo, itemId, movementType, replacePreviewUrl]);

  useEffect(() => {
    onPreviewStateChange({
      url: previewUrl,
      isGenerating: isGeneratingPreview,
      fileName: `${movementType}-moving-products-report-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  }, [isGeneratingPreview, movementType, onPreviewStateChange, previewUrl]);

  const formatNumber = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(Number.isFinite(value) ? value : 0);

  const handlePreview = async () => {
    setIsGeneratingPreview(true);
    try {
      const { data } = await reportQuery.refetch();
      if (!data) return;

      const [{ pdf }, { ProductMovementReportPDF }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/reports/ProductMovementReportPDF"),
      ]);

      const blob = await pdf(
        <ProductMovementReportPDF
          title={movementType === "fast" ? t("fastTitle") : t("slowTitle")}
          subtitle={movementType === "fast" ? t("fastSubtitle") : t("slowSubtitle")}
          generatedAtLabel={tReports("generatedAt")}
          periodLabel={t("period")}
          categoryLabel={t("category")}
          allCategoriesLabel={t("allCategories")}
          noValueLabel={t("noValue")}
          rankLabel={t("rank")}
          itemLabel={t("item")}
          categoryColumnLabel={t("category")}
          soldQtyLabel={t("soldQty")}
          revenueLabel={t("revenue")}
          velocityLabel={t("velocity")}
          stockLabel={t("stock")}
          stockValueLabel={t("stockValue")}
          daysCoverLabel={t("daysCover")}
          lastSoldLabel={t("lastSold")}
          totalProductsLabel={t("totalProducts")}
          totalQtySoldLabel={t("totalQtySold")}
          totalRevenueLabel={t("totalRevenue")}
          stockValueAtRiskLabel={movementType === "fast" ? t("stockValue") : t("stockValueAtRisk")}
          averageVelocityLabel={t("averageVelocity")}
          pageSummary={t("pageOfTotal", {
            page: formatNumber(data.pagination.page),
            totalPages: formatNumber(data.pagination.totalPages),
            total: formatNumber(data.pagination.total),
          })}
          periodValue={`${dateFrom} - ${dateTo}`}
          categoryValue={selectedCategory?.name || null}
          itemFilterValue={
            selectedItem
              ? `${selectedItem.name} (${selectedItem.code})`
              : tItemSelect("allItems")
          }
          totalProductsValue={formatNumber(data.summary.rowCount)}
          totalQtySoldValue={formatNumber(data.summary.totalQuantitySold, 2)}
          totalRevenueValue={formatCurrency(data.summary.totalRevenue)}
          stockValueAtRiskValue={formatCurrency(data.summary.totalStockValue)}
          averageVelocityValue={formatNumber(data.summary.averageDailyQuantity, 2)}
          rows={data.data}
          formatCurrency={formatCurrency}
          formatNumber={formatNumber}
        />
      ).toBlob();

      replacePreviewUrl(URL.createObjectURL(blob));
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  return (
    <div className={REPORT_PREVIEW_GRID_CLASS_NAME}>
      <div className={REPORT_PREVIEW_SETTINGS_CLASS_NAME}>
        <div className="space-y-1">
          <h3 className="font-semibold">{tReports("reportSettings")}</h3>
        </div>
        <div className={REPORT_PREVIEW_FIELDS_CLASS_NAME}>
          <div className="space-y-2">
            <label htmlFor="product-movement-report-item" className="text-sm font-medium">
              {t("item")}
            </label>
            <ReportItemSelect
              id="product-movement-report-item"
              value={selectedItem}
              onValueChange={setSelectedItem}
              enabled={open}
              disabled={isGeneratingPreview}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("startDate")}</label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("endDate")}</label>
            <Input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("category")}</label>
            <ItemCategorySelect
              value={categoryId}
              onValueChange={setCategoryId}
              valueField="id"
              allowAll
              onOptionChange={setSelectedCategory}
            />
          </div>
        </div>
        <div className={REPORT_PREVIEW_ACTIONS_CLASS_NAME}>
          <Button
            className="w-full"
            onClick={handlePreview}
            disabled={reportQuery.isFetching || isGeneratingPreview}
          >
            {isGeneratingPreview ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Eye className="mr-2 h-4 w-4" />
            )}
            {tReports("preview")}
          </Button>
        </div>
      </div>

      <div className={REPORT_PREVIEW_CONTENT_CLASS_NAME}>
        <PreviewFrame
          url={previewUrl}
          isGenerating={isGeneratingPreview}
          emptyLabel={tReports("previewPlaceholder")}
          loadingLabel={tReports("generatingPreview")}
          title={tReports("previewFrameTitle", { report: reportName })}
        />
      </div>
    </div>
  );
}

function AccountsReceivableAgingReportPreview({
  open,
  reportName,
  onPreviewStateChange,
}: {
  open: boolean;
  reportName: string;
  onPreviewStateChange: ReportPreviewPanelProps["onPreviewStateChange"];
}) {
  const tReports = useTranslations("reportsPage");
  const t = useTranslations("accountsReceivableAgingReportPage");
  const locale = useLocale();
  const { formatCurrency } = useCurrency();
  const [customerSearchInput, setCustomerSearchInput] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [asOfDate, setAsOfDate] = useState(new Date().toISOString().slice(0, 10));
  const [bucket, setBucket] = useState<AccountsReceivableAgingBucket>("all");
  const { previewUrl, isGeneratingPreview, setIsGeneratingPreview, replacePreviewUrl } =
    usePdfPreviewState(open);

  const { data: customersData, isLoading: isCustomersLoading } = useCustomers({
    search: customerSearch || undefined,
    page: 1,
    limit: 5,
    isActive: true,
  });
  const customers = customersData?.data || [];

  const reportQuery = useAccountsReceivableAgingReport({
    enabled: false,
    asOfDate,
    customerId: customerId || undefined,
    bucket,
    search: search || undefined,
    page: 1,
    limit: 50,
  });

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setCustomerSearch(customerSearchInput.trim());
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [customerSearchInput]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [searchInput]);

  useEffect(() => {
    replacePreviewUrl(null);
  }, [asOfDate, bucket, customerId, replacePreviewUrl, search]);

  useEffect(() => {
    onPreviewStateChange({
      url: previewUrl,
      isGenerating: isGeneratingPreview,
      fileName: `accounts-receivable-aging-report-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  }, [isGeneratingPreview, onPreviewStateChange, previewUrl]);

  const formatNumber = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(Number.isFinite(value) ? value : 0);

  const getBucketLabel = (value: AccountsReceivableAgingBucket) => {
    if (value === "current") return t("current");
    if (value === "1_30") return t("days1To30");
    if (value === "31_60") return t("days31To60");
    if (value === "61_90") return t("days61To90");
    if (value === "90_plus") return t("days90Plus");
    return t("allBuckets");
  };

  const handleCustomerChange = (nextCustomerId: string) => {
    setCustomerId(nextCustomerId);
    setSelectedCustomer(customers.find((customer) => customer.id === nextCustomerId) ?? null);
  };

  const clearCustomer = () => {
    setCustomerId("");
    setSelectedCustomer(null);
  };

  const handlePreview = async () => {
    setIsGeneratingPreview(true);
    try {
      const { data } = await reportQuery.refetch();
      if (!data) return;

      const [{ pdf }, { AccountsReceivableAgingReportPDF }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/reports/AccountsReceivableAgingReportPDF"),
      ]);

      const blob = await pdf(
        <AccountsReceivableAgingReportPDF
          title={t("title")}
          subtitle={t("subtitle")}
          generatedAtLabel={tReports("generatedAt")}
          asOfDateLabel={t("asOfDate")}
          customerLabel={t("customer")}
          bucketLabel={t("bucket")}
          allCustomersLabel={t("allCustomers")}
          customersLabel={t("customers")}
          invoicesLabel={t("invoices")}
          totalBalanceLabel={t("totalBalance")}
          currentLabel={t("current")}
          days1To30Label={t("days1To30")}
          days31To60Label={t("days31To60")}
          days61To90Label={t("days61To90")}
          days90PlusLabel={t("days90Plus")}
          invoiceDateLabel={t("invoiceDate")}
          dueDateLabel={t("dueDate")}
          daysOverdueLabel={t("daysOverdue")}
          balanceLabel={t("balance")}
          pageSummary={t("pageOfTotal", {
            page: formatNumber(data.pagination.page),
            totalPages: formatNumber(data.pagination.totalPages),
            total: formatNumber(data.pagination.total),
          })}
          asOfDateValue={asOfDate}
          customerValue={
            selectedCustomer ? `${selectedCustomer.code} - ${selectedCustomer.name}` : null
          }
          bucketValue={getBucketLabel(bucket)}
          summary={data.summary}
          rows={data.data}
          formatCurrency={formatCurrency}
          formatNumber={formatNumber}
        />
      ).toBlob();

      replacePreviewUrl(URL.createObjectURL(blob));
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  return (
    <div className={REPORT_PREVIEW_GRID_CLASS_NAME}>
      <div className={REPORT_PREVIEW_SETTINGS_CLASS_NAME}>
        <div className="space-y-1">
          <h3 className="font-semibold">{tReports("reportSettings")}</h3>
        </div>
        <div className={REPORT_PREVIEW_FIELDS_CLASS_NAME}>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("asOfDate")}</label>
            <Input
              type="date"
              value={asOfDate}
              onChange={(event) => setAsOfDate(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("customer")}</label>
            <div className="flex gap-2">
              <AsyncSearchCombobox<Customer>
                value={customerId}
                onValueChange={handleCustomerChange}
                searchValue={customerSearchInput}
                onSearchValueChange={setCustomerSearchInput}
                options={customers}
                selectedOption={selectedCustomer}
                getOptionValue={(customer) => customer.id}
                getOptionLabel={(customer) => `${customer.code} - ${customer.name}`}
                getOptionSearchValue={(customer) =>
                  `${customer.code} ${customer.name} ${customer.email} ${customer.phone}`
                }
                placeholder={t("allCustomers")}
                searchPlaceholder={t("customerSearchPlaceholder")}
                emptyMessage={t("customerEmpty")}
                loadingMessage={t("customerLoading")}
                isLoading={isCustomersLoading}
              />
              <Button
                type="button"
                variant="outline"
                onClick={clearCustomer}
                disabled={!customerId}
                className="shrink-0"
              >
                {t("clear")}
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("bucket")}</label>
            <Select
              value={bucket}
              onValueChange={(value) => setBucket(value as AccountsReceivableAgingBucket)}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("allBuckets")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allBuckets")}</SelectItem>
                <SelectItem value="current">{t("current")}</SelectItem>
                <SelectItem value="1_30">{t("days1To30")}</SelectItem>
                <SelectItem value="31_60">{t("days31To60")}</SelectItem>
                <SelectItem value="61_90">{t("days61To90")}</SelectItem>
                <SelectItem value="90_plus">{t("days90Plus")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("search")}</label>
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t("searchPlaceholder")}
            />
          </div>
        </div>
        <div className={REPORT_PREVIEW_ACTIONS_CLASS_NAME}>
          <Button
            className="w-full"
            onClick={handlePreview}
            disabled={reportQuery.isFetching || isGeneratingPreview}
          >
            {isGeneratingPreview ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Eye className="mr-2 h-4 w-4" />
            )}
            {tReports("preview")}
          </Button>
        </div>
      </div>

      <div className={REPORT_PREVIEW_CONTENT_CLASS_NAME}>
        <PreviewFrame
          url={previewUrl}
          isGenerating={isGeneratingPreview}
          emptyLabel={tReports("previewPlaceholder")}
          loadingLabel={tReports("generatingPreview")}
          title={tReports("previewFrameTitle", { report: reportName })}
        />
      </div>
    </div>
  );
}

function CustomerLedgerReportPreview({
  open,
  reportName,
  onPreviewStateChange,
}: {
  open: boolean;
  reportName: string;
  onPreviewStateChange: ReportPreviewPanelProps["onPreviewStateChange"];
}) {
  const tReports = useTranslations("reportsPage");
  const t = useTranslations("customerLedgerReportsPage");
  const locale = useLocale();
  const { formatCurrency } = useCurrency();
  const [customerSearchInput, setCustomerSearchInput] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [dateFrom, setDateFrom] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [dateTo, setDateTo] = useState(new Date().toISOString().slice(0, 10));
  const [sourceType, setSourceType] = useState<CustomerLedgerSourceType>("all");
  const { previewUrl, isGeneratingPreview, setIsGeneratingPreview, replacePreviewUrl } =
    usePdfPreviewState(open);

  const { data: customersData, isLoading: isCustomersLoading } = useCustomers({
    search: customerSearch || undefined,
    page: 1,
    limit: 5,
    isActive: true,
  });
  const customers = customersData?.data || [];

  const reportQuery = useCustomerLedger(customerId, {
    enabled: false,
    dateFrom,
    dateTo,
    sourceType,
    page: 1,
    limit: 50,
  });

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setCustomerSearch(customerSearchInput.trim());
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [customerSearchInput]);

  useEffect(() => {
    replacePreviewUrl(null);
  }, [customerId, dateFrom, dateTo, sourceType, replacePreviewUrl]);

  useEffect(() => {
    onPreviewStateChange({
      url: previewUrl,
      isGenerating: isGeneratingPreview,
      fileName: `customer-ledger-report-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  }, [isGeneratingPreview, onPreviewStateChange, previewUrl]);

  const formatNumber = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(Number.isFinite(value) ? value : 0);

  const getSourceLabel = () => {
    if (sourceType === "invoice") return t("invoices");
    if (sourceType === "payment") return t("payments");
    if (sourceType === "pos") return t("pos");
    return t("allSources");
  };

  const handleCustomerChange = (nextCustomerId: string) => {
    setCustomerId(nextCustomerId);
    setSelectedCustomer(customers.find((customer) => customer.id === nextCustomerId) ?? null);
  };

  const handlePreview = async () => {
    if (!customerId || !selectedCustomer) return;

    setIsGeneratingPreview(true);
    try {
      const { data } = await reportQuery.refetch();
      if (!data) return;

      const [{ pdf }, { CustomerLedgerReportPDF }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/reports/CustomerLedgerReportPDF"),
      ]);

      const blob = await pdf(
        <CustomerLedgerReportPDF
          title={t("title")}
          subtitle={t("subtitle")}
          generatedAtLabel={tReports("generatedAt")}
          customerLabel={t("customer")}
          periodLabel={t("period")}
          sourceLabel={t("source")}
          openingBalanceLabel={t("openingBalance")}
          periodDebitsLabel={t("periodDebits")}
          periodCreditsLabel={t("periodCredits")}
          closingBalanceLabel={t("closingBalance")}
          dateLabel={t("date")}
          documentLabel={t("document")}
          typeLabel={t("source")}
          descriptionLabel={t("description")}
          debitLabel={t("debit")}
          creditLabel={t("credit")}
          balanceLabel={t("balance")}
          noValueLabel="--"
          pageSummary={t("pageOfTotal", {
            page: formatNumber(data.pagination.page),
            totalPages: formatNumber(data.pagination.totalPages),
            total: formatNumber(data.pagination.total),
          })}
          customerValue={`${selectedCustomer.code} - ${selectedCustomer.name}`}
          periodValue={`${dateFrom} - ${dateTo}`}
          sourceValue={getSourceLabel()}
          summary={data.summary}
          rows={data.data}
          formatCurrency={formatCurrency}
        />
      ).toBlob();

      replacePreviewUrl(URL.createObjectURL(blob));
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  return (
    <div className={REPORT_PREVIEW_GRID_CLASS_NAME}>
      <div className={REPORT_PREVIEW_SETTINGS_CLASS_NAME}>
        <div className="space-y-1">
          <h3 className="font-semibold">{tReports("reportSettings")}</h3>
        </div>
        <div className={REPORT_PREVIEW_FIELDS_CLASS_NAME}>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("customer")}</label>
            <AsyncSearchCombobox<Customer>
              value={customerId}
              onValueChange={handleCustomerChange}
              searchValue={customerSearchInput}
              onSearchValueChange={setCustomerSearchInput}
              options={customers}
              selectedOption={selectedCustomer}
              getOptionValue={(customer) => customer.id}
              getOptionLabel={(customer) => `${customer.code} - ${customer.name}`}
              getOptionSearchValue={(customer) =>
                `${customer.code} ${customer.name} ${customer.email} ${customer.phone}`
              }
              placeholder={t("customerPlaceholder")}
              searchPlaceholder={t("customerSearchPlaceholder")}
              emptyMessage={t("customerEmpty")}
              loadingMessage={t("customerLoading")}
              isLoading={isCustomersLoading}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("startDate")}</label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("endDate")}</label>
            <Input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("source")}</label>
            <Select
              value={sourceType}
              onValueChange={(value) => setSourceType(value as CustomerLedgerSourceType)}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("allSources")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allSources")}</SelectItem>
                <SelectItem value="invoice">{t("invoices")}</SelectItem>
                <SelectItem value="payment">{t("payments")}</SelectItem>
                <SelectItem value="pos">{t("pos")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className={REPORT_PREVIEW_ACTIONS_CLASS_NAME}>
          <Button
            className="w-full"
            onClick={handlePreview}
            disabled={reportQuery.isFetching || isGeneratingPreview || !customerId}
          >
            {isGeneratingPreview ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Eye className="mr-2 h-4 w-4" />
            )}
            {tReports("preview")}
          </Button>
        </div>
      </div>

      <div className={REPORT_PREVIEW_CONTENT_CLASS_NAME}>
        <PreviewFrame
          url={previewUrl}
          isGenerating={isGeneratingPreview}
          emptyLabel={tReports("previewPlaceholder")}
          loadingLabel={tReports("generatingPreview")}
          title={tReports("previewFrameTitle", { report: reportName })}
        />
      </div>
    </div>
  );
}

function StockReportsPreview({
  open,
  reportName,
  onPreviewStateChange,
}: {
  open: boolean;
  reportName: string;
  onPreviewStateChange: ReportPreviewPanelProps["onPreviewStateChange"];
}) {
  const tReports = useTranslations("reportsPage");
  const t = useTranslations("stockReportsPage");
  const locale = useLocale();
  type StockMovementGroupBy = NonNullable<StockMovementFilters["groupBy"]>;
  type StockValuationGroupBy = NonNullable<StockValuationFilters["groupBy"]>;

  const [reportMode, setReportMode] = useState<"movement" | "valuation">("movement");
  const [movementStartDate, setMovementStartDate] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [movementEndDate, setMovementEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [movementWarehouseId, setMovementWarehouseId] = useState("all");
  const [movementItem, setMovementItem] = useState<ReportItemOption | null>(null);
  const [movementGroupBy, setMovementGroupBy] = useState<StockMovementGroupBy>("item");
  const [valuationWarehouseId, setValuationWarehouseId] = useState("all");
  const [valuationItem, setValuationItem] = useState<ReportItemOption | null>(null);
  const [valuationCategory, setValuationCategory] = useState("all");
  const [valuationGroupBy, setValuationGroupBy] = useState<StockValuationGroupBy>("item");
  // Only the valuation Category filter still needs the item page, so movement
  // never pays for that request.
  const { data: itemsData } = useItems({
    limit: 50,
    enabled: open && reportMode === "valuation",
  });
  const { data: warehousesData } = useWarehouses({ limit: 50 });
  const warehouses = warehousesData?.data || [];
  const categories = useMemo(
    () => Array.from(new Set((itemsData?.data ?? []).map((item) => item.category).filter(Boolean))),
    [itemsData?.data]
  );
  const { previewUrl, isGeneratingPreview, setIsGeneratingPreview, replacePreviewUrl } =
    usePdfPreviewState(open);
  // Each picker filters by an exact id, so neither report receives a prose
  // search term from this preview.
  const movementItemId = movementItem?.id;
  const valuationItemId = valuationItem?.id;

  const movementQuery = useStockMovement({
    enabled: false,
    startDate: movementStartDate,
    endDate: movementEndDate,
    warehouseId: movementWarehouseId === "all" ? undefined : movementWarehouseId,
    itemId: movementItemId,
    groupBy: movementGroupBy,
  });
  const valuationQuery = useStockValuation({
    enabled: false,
    warehouseId: valuationWarehouseId === "all" ? undefined : valuationWarehouseId,
    itemId: valuationItemId,
    category: valuationCategory === "all" ? undefined : valuationCategory,
    groupBy: valuationGroupBy,
  });

  useEffect(() => {
    replacePreviewUrl(null);
  }, [
    reportMode,
    movementStartDate,
    movementEndDate,
    movementWarehouseId,
    movementItemId,
    movementGroupBy,
    valuationWarehouseId,
    valuationItemId,
    valuationCategory,
    valuationGroupBy,
    replacePreviewUrl,
  ]);

  useEffect(() => {
    onPreviewStateChange({
      url: previewUrl,
      isGenerating: isGeneratingPreview,
      fileName: `stock-report-${reportMode}-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  }, [isGeneratingPreview, onPreviewStateChange, previewUrl, reportMode]);

  const formatNumber = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(Number.isFinite(value) ? value : 0);

  const handlePreview = async () => {
    if (reportMode === "movement") {
      setIsGeneratingPreview(true);
      try {
        const { data } = await movementQuery.refetch();
        if (!data) return;

        const [{ pdf }, { StockMovementReportPDF }] = await Promise.all([
          import("@react-pdf/renderer"),
          import("@/components/reports/StockReportsPDF"),
        ]);

        const blob = await pdf(
          <StockMovementReportPDF
            title={t("movementTab")}
            subtitle={t("subtitle")}
            generatedAtLabel={tReports("generatedAt")}
            itemLabel={t("item")}
            warehouseLabel={t("warehouse")}
            inQtyLabel={t("inQty")}
            outQtyLabel={t("outQty")}
            netLabel={t("net")}
            inValueLabel={t("inValue")}
            outValueLabel={t("outValue")}
            netValueLabel={t("netValue")}
            transactionsLabel={t("transactions")}
            noValueLabel="--"
            pageSummary={tReports("previewRowCount", {
              count: formatNumber(data.data.length),
            })}
            rows={data.data}
          />
        ).toBlob();

        replacePreviewUrl(URL.createObjectURL(blob));
      } finally {
        setIsGeneratingPreview(false);
      }
      return;
    }

    setIsGeneratingPreview(true);
    try {
      const { data } = await valuationQuery.refetch();
      if (!data) return;

      const [{ pdf }, { StockValuationReportPDF }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/reports/StockReportsPDF"),
      ]);

      const blob = await pdf(
        <StockValuationReportPDF
          title={t("valuationTab")}
          subtitle={t("subtitle")}
          generatedAtLabel={tReports("generatedAt")}
          itemLabel={t("item")}
          warehouseLabel={t("warehouse")}
          categoryLabel={t("category")}
          qtyOnHandLabel={t("qtyOnHand")}
          unitCostLabel={t("unitCost")}
          totalValueLabel={t("totalValue")}
          noValueLabel="--"
          pageSummary={tReports("previewRowCount", {
            count: formatNumber(data.data.length),
          })}
          rows={data.data}
        />
      ).toBlob();

      replacePreviewUrl(URL.createObjectURL(blob));
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  const activeQuery = reportMode === "movement" ? movementQuery : valuationQuery;

  return (
    <div className={REPORT_PREVIEW_GRID_CLASS_NAME}>
      <div className={REPORT_PREVIEW_SETTINGS_CLASS_NAME}>
        <div className="space-y-1">
          <h3 className="font-semibold">{tReports("reportSettings")}</h3>
        </div>
        <div className={REPORT_PREVIEW_FIELDS_CLASS_NAME}>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("title")}</label>
            <Select
              value={reportMode}
              onValueChange={(value) => setReportMode(value as "movement" | "valuation")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="movement">{t("movementTab")}</SelectItem>
                <SelectItem value="valuation">{t("valuationTab")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {reportMode === "movement" ? (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("startDate")}</label>
                <Input
                  type="date"
                  value={movementStartDate}
                  onChange={(event) => setMovementStartDate(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("endDate")}</label>
                <Input
                  type="date"
                  value={movementEndDate}
                  onChange={(event) => setMovementEndDate(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("groupBy")}</label>
                <Select
                  value={movementGroupBy}
                  onValueChange={(value) => setMovementGroupBy(value as StockMovementGroupBy)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="item">{t("byItem")}</SelectItem>
                    <SelectItem value="warehouse">{t("byWarehouse")}</SelectItem>
                    <SelectItem value="item-warehouse">{t("byItemWarehouse")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("warehouse")}</label>
                <Select value={movementWarehouseId} onValueChange={setMovementWarehouseId}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("allWarehouses")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("allWarehouses")}</SelectItem>
                    {warehouses.map((warehouse) => (
                      <SelectItem key={warehouse.id} value={warehouse.id}>
                        {warehouse.code} - {warehouse.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label htmlFor="stock-movement-report-item" className="text-sm font-medium">
                  {t("item")}
                </label>
                <ReportItemSelect
                  id="stock-movement-report-item"
                  value={movementItem}
                  onValueChange={setMovementItem}
                  enabled={open}
                  disabled={isGeneratingPreview}
                />
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("groupBy")}</label>
                <Select
                  value={valuationGroupBy}
                  onValueChange={(value) => setValuationGroupBy(value as StockValuationGroupBy)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="item">{t("byItem")}</SelectItem>
                    <SelectItem value="warehouse">{t("byWarehouse")}</SelectItem>
                    <SelectItem value="category">{t("byCategory")}</SelectItem>
                    <SelectItem value="item-warehouse">{t("byItemWarehouse")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("warehouse")}</label>
                <Select value={valuationWarehouseId} onValueChange={setValuationWarehouseId}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("allWarehouses")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("allWarehouses")}</SelectItem>
                    {warehouses.map((warehouse) => (
                      <SelectItem key={warehouse.id} value={warehouse.id}>
                        {warehouse.code} - {warehouse.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label htmlFor="stock-valuation-report-item" className="text-sm font-medium">
                  {t("item")}
                </label>
                <ReportItemSelect
                  id="stock-valuation-report-item"
                  value={valuationItem}
                  onValueChange={setValuationItem}
                  enabled={open}
                  disabled={isGeneratingPreview}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("category")}</label>
                <Select value={valuationCategory} onValueChange={setValuationCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("allCategories")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("allCategories")}</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </div>
        <div className={REPORT_PREVIEW_ACTIONS_CLASS_NAME}>
          <Button
            className="w-full"
            onClick={handlePreview}
            disabled={activeQuery.isFetching || isGeneratingPreview}
          >
            {isGeneratingPreview ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Eye className="mr-2 h-4 w-4" />
            )}
            {tReports("preview")}
          </Button>
        </div>
      </div>

      <div className={REPORT_PREVIEW_CONTENT_CLASS_NAME}>
        <PreviewFrame
          url={previewUrl}
          isGenerating={isGeneratingPreview}
          emptyLabel={tReports("previewPlaceholder")}
          loadingLabel={tReports("generatingPreview")}
          title={tReports("previewFrameTitle", { report: reportName })}
        />
      </div>
    </div>
  );
}

function ItemLocationBatchReportPreview({
  open,
  reportName,
  onPreviewStateChange,
}: {
  open: boolean;
  reportName: string;
  onPreviewStateChange: ReportPreviewPanelProps["onPreviewStateChange"];
}) {
  const tReports = useTranslations("reportsPage");
  const t = useTranslations("itemLocationBatchReportPage");
  const appLocale = useLocale();
  const locale = isLocale(appLocale) ? appLocale : defaultLocale;
  const renderController = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      renderController.current?.abort();
    };
  }, [open]);
  const [warehouseId, setWarehouseId] = useState("all");
  const [selectedLocations, setSelectedLocations] = useState<ReportLocationOption[]>([]);
  const [selectedItems, setSelectedItems] = useState<ReportItemOption[]>([]);
  const [groupBy, setGroupBy] = useState<ItemLocationReportGroupBy>("item");
  const [includeEmptyBatches, setIncludeEmptyBatches] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const { previewUrl, isGeneratingPreview, setIsGeneratingPreview, replacePreviewUrl } =
    usePdfPreviewState(open);
  const itemIds = useMemo(() => selectedItems.map(({ id }) => id), [selectedItems]);
  const locationIds = useMemo(() => selectedLocations.map(({ id }) => id), [selectedLocations]);
  const reportQuery = useItemLocationBatchReport({
    enabled: false,
    locale,
    warehouseId: warehouseId === "all" ? undefined : warehouseId,
    locationIds: locationIds.length ? locationIds : undefined,
    itemIds: itemIds.length ? itemIds : undefined,
    groupBy,
    includeEmptyBatches,
  });

  useEffect(() => {
    replacePreviewUrl(null);
    setPreviewError(null);
  }, [warehouseId, locationIds, itemIds, groupBy, includeEmptyBatches, replacePreviewUrl]);

  useEffect(() => {
    onPreviewStateChange({
      url: previewUrl,
      isGenerating: isGeneratingPreview,
      fileName,
    });
  }, [fileName, isGeneratingPreview, onPreviewStateChange, previewUrl]);

  const handlePreview = async () => {
    renderController.current?.abort();
    const controller = new AbortController();
    renderController.current = controller;
    setIsGeneratingPreview(true);
    setPreviewError(null);
    try {
      const { data, error } = await reportQuery.refetch();
      if (error) throw error;
      if (!data) return;

      const title = t("title");
      const generatedAt = new Date();
      const blob = await renderItemLocationReportPdf(
        {
          title,
          subtitle: t("subtitle"),
          generatedAtLabel: tReports("generatedAt"),
          generatedAt: generatedAt.toLocaleString(),
          itemLabel: t("item"),
          warehouseLocationLabel: t("warehouseLocation"),
          batchLabel: t("batch"),
          locationLabel: t("location"),
          locationSkuLabel: t("locationSku"),
          onHandLabel: t("onHand"),
          reservedLabel: t("reserved"),
          availableLabel: t("available"),
          noValueLabel: t("noValue"),
          groupBy,
          noRowsLabel: t("noRows"),
          subtotalLabel: t("subtotal"),
          groupSubtotals: data.groupSubtotals,
          rows: data.data,
        },
        controller.signal
      );
      if (controller.signal.aborted) return;

      const nextFileName = `${title} - ${format(generatedAt, "yyyy-MM-dd")}.pdf`;
      const blobUrl = URL.createObjectURL(blob);
      const namedUrl = await getNamedPdfPreviewUrl(blobUrl, nextFileName);
      if (controller.signal.aborted) {
        URL.revokeObjectURL(blobUrl);
        return;
      }
      setFileName(nextFileName);
      setViewerUrl(namedUrl);
      replacePreviewUrl(blobUrl);
    } catch (error) {
      if (controller.signal.aborted) return;
      setPreviewError(
        error instanceof Error && error.message === "REPORT_TOO_LARGE"
          ? t("tooLarge")
          : error instanceof Error && error.message === "REPORT_INCOMPLETE"
            ? t("incomplete")
            : error instanceof Error && error.message === "REPORT_PDF_TIMEOUT"
              ? t("previewTimeout")
              : t("loadError")
      );
    } finally {
      if (renderController.current === controller) setIsGeneratingPreview(false);
    }
  };

  return (
    <div className={REPORT_PREVIEW_GRID_CLASS_NAME}>
      <div className={REPORT_PREVIEW_SETTINGS_CLASS_NAME}>
        <div className="space-y-1">
          <h3 className="font-semibold">{tReports("reportSettings")}</h3>
        </div>
        <fieldset
          disabled={isGeneratingPreview}
          className={REPORT_PREVIEW_FIELDS_CLASS_NAME}
        >
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("warehouse")}</label>
            <WarehouseSelect
              value={warehouseId === "all" ? "" : warehouseId}
              onValueChange={(value) => {
                const nextWarehouse = value || "all";
                if (nextWarehouse === warehouseId) return;
                setWarehouseId(nextWarehouse);
                setSelectedLocations([]);
              }}
              scope="current_business_unit"
              allowAll
            />
          </div>
          <ReportLocationMultiSelect
            key={warehouseId}
            warehouseId={warehouseId === "all" ? undefined : warehouseId}
            value={selectedLocations}
            onValueChange={setSelectedLocations}
            enabled={open}
            disabled={isGeneratingPreview}
          />
          <ReportItemMultiSelect
            value={selectedItems}
            onValueChange={setSelectedItems}
            enabled={open}
            disabled={isGeneratingPreview}
          />
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("groupBy")}</label>
            <Select
              value={groupBy}
              onValueChange={(value) => {
                if (isItemLocationReportGroupBy(value)) setGroupBy(value);
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="item">{t("item")}</SelectItem>
                <SelectItem value="batch">{t("batch")}</SelectItem>
                <SelectItem value="location">{t("location")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <Checkbox
              checked={includeEmptyBatches}
              onCheckedChange={(checked) => setIncludeEmptyBatches(checked === true)}
            />
            {t("includeEmptyBatches")}
          </label>
        </fieldset>
        <div className={REPORT_PREVIEW_ACTIONS_CLASS_NAME}>
          <Button
            className="w-full"
            onClick={handlePreview}
            disabled={reportQuery.isFetching || isGeneratingPreview}
          >
            {isGeneratingPreview ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Eye className="mr-2 h-4 w-4" />
            )}
            {tReports("preview")}
          </Button>
          {isGeneratingPreview && (
            <Button
              variant="outline"
              className="mt-2 w-full"
              onClick={() => {
                renderController.current?.abort();
                setIsGeneratingPreview(false);
              }}
            >
              {t("cancelPreview")}
            </Button>
          )}
        </div>
      </div>
      <div className={REPORT_PREVIEW_CONTENT_CLASS_NAME}>
        {previewError && (
          <p role="alert" className="text-sm text-destructive">
            {previewError}
          </p>
        )}
        <PreviewFrame
          url={previewUrl ? viewerUrl : null}
          isGenerating={isGeneratingPreview}
          emptyLabel={tReports("previewPlaceholder")}
          loadingLabel={tReports("generatingPreview")}
          title={tReports("previewFrameTitle", { report: reportName })}
        />
      </div>
    </div>
  );
}

function PickingEfficiencyReportPreview({
  open,
  reportName,
  onPreviewStateChange,
}: {
  open: boolean;
  reportName: string;
  onPreviewStateChange: ReportPreviewPanelProps["onPreviewStateChange"];
}) {
  const tReports = useTranslations("reportsPage");
  const t = useTranslations("pickingEfficiencyReportPage");
  const locale = useLocale();
  const [startDate, setStartDate] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [warehouseId, setWarehouseId] = useState("all");
  const [pickerUserId, setPickerUserId] = useState("all");
  const [groupBy, setGroupBy] =
    useState<NonNullable<PickingEfficiencyFilters["groupBy"]>>("picker");
  const { data: warehousesData } = useWarehouses({ limit: 50 });
  const { data: usersData } = useUsers({ page: 1, limit: 50, isActive: true });
  const warehouses = warehousesData?.data || [];
  const users = usersData?.data || [];
  const { previewUrl, isGeneratingPreview, setIsGeneratingPreview, replacePreviewUrl } =
    usePdfPreviewState(open);

  const reportQuery = usePickingEfficiencyReport({
    enabled: false,
    startDate,
    endDate,
    warehouseId: warehouseId === "all" ? undefined : warehouseId,
    pickerUserId: pickerUserId === "all" ? undefined : pickerUserId,
    groupBy,
  });

  useEffect(() => {
    replacePreviewUrl(null);
  }, [startDate, endDate, warehouseId, pickerUserId, groupBy, replacePreviewUrl]);

  useEffect(() => {
    onPreviewStateChange({
      url: previewUrl,
      isGenerating: isGeneratingPreview,
      fileName: `picking-efficiency-report-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  }, [isGeneratingPreview, onPreviewStateChange, previewUrl]);

  const formatNumber = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(Number.isFinite(value) ? value : 0);

  const handlePreview = async () => {
    setIsGeneratingPreview(true);
    try {
      const { data } = await reportQuery.refetch();
      if (!data) return;

      const [{ pdf }, { PickingEfficiencyReportPDF }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/reports/PickingEfficiencyReportPDF"),
      ]);

      const blob = await pdf(
        <PickingEfficiencyReportPDF
          title={t("title")}
          subtitle={t("subtitle")}
          generatedAtLabel={tReports("generatedAt")}
          groupLabel={groupBy === "picker" ? t("pickerLabel") : t("warehouseLabel")}
          pickListsLabel={t("pickListsLabel")}
          linesLabel={t("lines")}
          linesPerHourLabel={t("linesPerHour")}
          accuracyLabel={t("accuracy")}
          shortRateLabel={t("shortRate")}
          avgTimeLabel={t("avgTime")}
          utilizationLabel={t("utilization")}
          noValueLabel={t("unknown")}
          pageSummary={tReports("previewRowCount", {
            count: formatNumber(data.data.length),
          })}
          rows={data.data}
        />
      ).toBlob();

      replacePreviewUrl(URL.createObjectURL(blob));
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  return (
    <div className={REPORT_PREVIEW_GRID_CLASS_NAME}>
      <div className={REPORT_PREVIEW_SETTINGS_CLASS_NAME}>
        <div className="space-y-1">
          <h3 className="font-semibold">{tReports("reportSettings")}</h3>
        </div>
        <div className={REPORT_PREVIEW_FIELDS_CLASS_NAME}>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("startDate")}</label>
            <Input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("endDate")}</label>
            <Input
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("warehouse")}</label>
            <Select value={warehouseId} onValueChange={setWarehouseId}>
              <SelectTrigger>
                <SelectValue placeholder={t("allWarehouses")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allWarehouses")}</SelectItem>
                {warehouses.map((warehouse) => (
                  <SelectItem key={warehouse.id} value={warehouse.id}>
                    {warehouse.code} - {warehouse.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("picker")}</label>
            <Select value={pickerUserId} onValueChange={setPickerUserId}>
              <SelectTrigger>
                <SelectValue placeholder={t("allPickers")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allPickers")}</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {[user.first_name, user.last_name].filter(Boolean).join(" ").trim() ||
                      user.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("primaryTable")}</label>
            <Select value={groupBy} onValueChange={(value) => setGroupBy(value as typeof groupBy)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="picker">{t("byPicker")}</SelectItem>
                <SelectItem value="warehouse">{t("byWarehouse")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className={REPORT_PREVIEW_ACTIONS_CLASS_NAME}>
          <Button
            className="w-full"
            onClick={handlePreview}
            disabled={reportQuery.isFetching || isGeneratingPreview}
          >
            {isGeneratingPreview ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Eye className="mr-2 h-4 w-4" />
            )}
            {tReports("preview")}
          </Button>
        </div>
      </div>
      <div className={REPORT_PREVIEW_CONTENT_CLASS_NAME}>
        <PreviewFrame
          url={previewUrl}
          isGenerating={isGeneratingPreview}
          emptyLabel={tReports("previewPlaceholder")}
          loadingLabel={tReports("generatingPreview")}
          title={tReports("previewFrameTitle", { report: reportName })}
        />
      </div>
    </div>
  );
}

function TransformationEfficiencyReportPreview({
  open,
  reportName,
  onPreviewStateChange,
}: {
  open: boolean;
  reportName: string;
  onPreviewStateChange: ReportPreviewPanelProps["onPreviewStateChange"];
}) {
  const tReports = useTranslations("reportsPage");
  const t = useTranslations("transformationEfficiencyReportPage");
  const locale = useLocale();
  const [startDate, setStartDate] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [warehouseId, setWarehouseId] = useState("all");
  const [templateId, setTemplateId] = useState("all");
  const [groupBy, setGroupBy] = useState<"template" | "warehouse">("template");
  const [status, setStatus] = useState<"COMPLETED" | "PREPARING" | "DRAFT" | "CANCELLED" | "ALL">(
    "COMPLETED"
  );
  const { data: warehousesData } = useWarehouses({ limit: 50 });
  const { data: templatesData } = useTransformationTemplates({
    page: 1,
    limit: 50,
    isActive: true,
  });
  const warehouses = warehousesData?.data || [];
  const templates = templatesData?.data || [];
  const { previewUrl, isGeneratingPreview, setIsGeneratingPreview, replacePreviewUrl } =
    usePdfPreviewState(open);

  const reportQuery = useTransformationEfficiencyReport({
    enabled: false,
    startDate,
    endDate,
    warehouseId: warehouseId === "all" ? undefined : warehouseId,
    templateId: templateId === "all" ? undefined : templateId,
    groupBy,
    status,
  });

  useEffect(() => {
    replacePreviewUrl(null);
  }, [startDate, endDate, warehouseId, templateId, groupBy, status, replacePreviewUrl]);

  useEffect(() => {
    onPreviewStateChange({
      url: previewUrl,
      isGenerating: isGeneratingPreview,
      fileName: `transformation-efficiency-report-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  }, [isGeneratingPreview, onPreviewStateChange, previewUrl]);

  const formatNumber = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(Number.isFinite(value) ? value : 0);

  const handlePreview = async () => {
    setIsGeneratingPreview(true);
    try {
      const { data } = await reportQuery.refetch();
      if (!data) return;

      const [{ pdf }, { TransformationEfficiencyReportPDF }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/reports/TransformationEfficiencyReportPDF"),
      ]);

      const blob = await pdf(
        <TransformationEfficiencyReportPDF
          title={t("title")}
          subtitle={t("subtitle")}
          generatedAtLabel={tReports("generatedAt")}
          groupLabel={groupBy === "template" ? t("templateLabel") : t("warehouseLabel")}
          ordersLabel={t("orders")}
          yieldLabel={t("yield")}
          wasteLabel={t("waste")}
          planLabel={t("plan")}
          avgCycleLabel={t("avgCycle")}
          varianceLabel={t("variance")}
          noValueLabel={t("unknown")}
          pageSummary={tReports("previewRowCount", {
            count: formatNumber(data.data.length),
          })}
          rows={data.data}
        />
      ).toBlob();

      replacePreviewUrl(URL.createObjectURL(blob));
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  return (
    <div className={REPORT_PREVIEW_GRID_CLASS_NAME}>
      <div className={REPORT_PREVIEW_SETTINGS_CLASS_NAME}>
        <div className="space-y-1">
          <h3 className="font-semibold">{tReports("reportSettings")}</h3>
        </div>
        <div className={REPORT_PREVIEW_FIELDS_CLASS_NAME}>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("startDate")}</label>
            <Input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("endDate")}</label>
            <Input
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("warehouse")}</label>
            <Select value={warehouseId} onValueChange={setWarehouseId}>
              <SelectTrigger>
                <SelectValue placeholder={t("allWarehouses")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allWarehouses")}</SelectItem>
                {warehouses.map((warehouse) => (
                  <SelectItem key={warehouse.id} value={warehouse.id}>
                    {warehouse.code} - {warehouse.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("template")}</label>
            <Select value={templateId} onValueChange={setTemplateId}>
              <SelectTrigger>
                <SelectValue placeholder={t("allTemplates")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allTemplates")}</SelectItem>
                {templates.map((template) => (
                  <SelectItem key={template.id} value={template.id}>
                    {template.template_code} - {template.template_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("status")}</label>
            <Select value={status} onValueChange={(value) => setStatus(value as typeof status)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="COMPLETED">{t("completed")}</SelectItem>
                <SelectItem value="PREPARING">{t("preparing")}</SelectItem>
                <SelectItem value="DRAFT">{t("draft")}</SelectItem>
                <SelectItem value="CANCELLED">{t("cancelled")}</SelectItem>
                <SelectItem value="ALL">{t("all")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("primaryTable")}</label>
            <Select value={groupBy} onValueChange={(value) => setGroupBy(value as typeof groupBy)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="template">{t("byTemplate")}</SelectItem>
                <SelectItem value="warehouse">{t("byWarehouse")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className={REPORT_PREVIEW_ACTIONS_CLASS_NAME}>
          <Button
            className="w-full"
            onClick={handlePreview}
            disabled={reportQuery.isFetching || isGeneratingPreview}
          >
            {isGeneratingPreview ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Eye className="mr-2 h-4 w-4" />
            )}
            {tReports("preview")}
          </Button>
        </div>
      </div>
      <div className={REPORT_PREVIEW_CONTENT_CLASS_NAME}>
        <PreviewFrame
          url={previewUrl}
          isGenerating={isGeneratingPreview}
          emptyLabel={tReports("previewPlaceholder")}
          loadingLabel={tReports("generatingPreview")}
          title={tReports("previewFrameTitle", { report: reportName })}
        />
      </div>
    </div>
  );
}

export function ReportPreviewDialog({
  open,
  onOpenChange,
  reportName,
  reportType,
}: ReportPreviewDialogProps) {
  const tReports = useTranslations("reportsPage");
  const [previewState, setPreviewState] = useState({
    url: null as string | null,
    isGenerating: false,
    fileName: "report-preview.pdf",
  });

  useEffect(() => {
    if (!open) {
      setPreviewState({
        url: null,
        isGenerating: false,
        fileName: "report-preview.pdf",
      });
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[92vh] max-w-[88vw] flex-col gap-0 overflow-hidden p-0 xl:max-w-[1500px]">
        <DialogHeader className="border-b px-6 py-4">
          <DialogTitle>{tReports("previewDialogTitle", { report: reportName })}</DialogTitle>
          <DialogDescription>{tReports("previewDialogDescription")}</DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-hidden px-6 py-5">
          {reportType === "inventory" && (
            <InventoryReportPreview
              open={open}
              reportName={reportName}
              onPreviewStateChange={setPreviewState}
            />
          )}
          {reportType === "inventory-box-count" && (
            <InventoryBoxCountReportPreview
              open={open}
              reportName={reportName}
              onPreviewStateChange={setPreviewState}
            />
          )}
          {reportType === "expired-batches" && (
            <ExpiredBatchesReportPreview
              open={open}
              reportName={reportName}
              onPreviewStateChange={setPreviewState}
            />
          )}
          {reportType === "stock-aging" && (
            <StockAgingReportPreview
              open={open}
              reportName={reportName}
              onPreviewStateChange={setPreviewState}
            />
          )}
          {reportType === "shipments" && (
            <ShipmentsReportPreview
              open={open}
              reportName={reportName}
              onPreviewStateChange={setPreviewState}
            />
          )}
          {reportType === "stock" && (
            <StockReportsPreview
              open={open}
              reportName={reportName}
              onPreviewStateChange={setPreviewState}
            />
          )}
          {reportType === "item-location-batch" && (
            <ItemLocationBatchReportPreview
              open={open}
              reportName={reportName}
              onPreviewStateChange={setPreviewState}
            />
          )}
          {reportType === "delivery-performance" && (
            <DeliveryPerformanceReportPreview
              open={open}
              reportName={reportName}
              onPreviewStateChange={setPreviewState}
            />
          )}
          {reportType === "picking-efficiency" && (
            <PickingEfficiencyReportPreview
              open={open}
              reportName={reportName}
              onPreviewStateChange={setPreviewState}
            />
          )}
          {reportType === "transformation-efficiency" && (
            <TransformationEfficiencyReportPreview
              open={open}
              reportName={reportName}
              onPreviewStateChange={setPreviewState}
            />
          )}
          {reportType === "fast-moving-products" && (
            <ProductMovementReportPreview
              open={open}
              reportName={reportName}
              movementType="fast"
              onPreviewStateChange={setPreviewState}
            />
          )}
          {reportType === "slow-moving-products" && (
            <ProductMovementReportPreview
              open={open}
              reportName={reportName}
              movementType="slow"
              onPreviewStateChange={setPreviewState}
            />
          )}
          {reportType === "customer-ledger" && (
            <CustomerLedgerReportPreview
              open={open}
              reportName={reportName}
              onPreviewStateChange={setPreviewState}
            />
          )}
          {reportType === "accounts-receivable-aging" && (
            <AccountsReceivableAgingReportPreview
              open={open}
              reportName={reportName}
              onPreviewStateChange={setPreviewState}
            />
          )}
        </div>

        <DialogFooter className="border-t px-6 py-4">
          <Button
            variant="outline"
            onClick={() => printPdfPreview(previewState.url)}
            disabled={!previewState.url || previewState.isGenerating}
          >
            <Printer className="mr-2 h-4 w-4" />
            {tReports("print")}
          </Button>
          <Button
            variant="outline"
            onClick={() => downloadPdfPreview(previewState.url, previewState.fileName)}
            disabled={!previewState.url || previewState.isGenerating}
          >
            <Download className="mr-2 h-4 w-4" />
            {tReports("downloadPdf")}
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {tReports("cancel")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
