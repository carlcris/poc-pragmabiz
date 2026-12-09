"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { getTransactionEntryErrorMessage } from "@/lib/transaction-entry-error-message";
import { toast } from "sonner";
import dynamic from "next/dynamic";
import {
  Plus,
  Search,
  Pencil,
  Filter,
  FileText,
  CheckCircle,
  XCircle,
  Truck,
  Package,
  Clock,
  Receipt,
  ClipboardList,
  MoreVertical,
} from "lucide-react";
import {
  useSalesOrders,
  useConvertToInvoice,
  useConfirmOrder,
  useCreateFrameJobOrder,
  useCancelOrder,
} from "@/hooks/useSalesOrders";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusText } from "@/components/shared/StatusText";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DataTablePagination } from "@/components/shared/DataTablePagination";
import { useCurrency } from "@/hooks/useCurrency";
import type { SalesOrder, SalesOrderStatus } from "@/types/sales-order";
import { WarehouseLocationSelect } from "@/components/warehouses/WarehouseLocationSelect";
import { WarehouseSelect } from "@/components/warehouses/WarehouseSelect";

const SalesOrderFormDialog = dynamic(
  () =>
    import("@/components/sales-orders/SalesOrderFormDialog").then(
      (mod) => mod.SalesOrderFormDialog
    ),
  { ssr: false }
);

export default function SalesOrdersPage() {
  const t = useTranslations("salesOrdersPage");
  const tCommon = useTranslations("common");
  const tJobOrder = useTranslations("frameJobOrderToasts");
  const tEntryErrors = useTranslations("transactionEntryErrors");
  const locale = useLocale();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);
  const [orderDialogMode, setOrderDialogMode] = useState<"view" | "edit">("view");
  const [selectedOrder, setSelectedOrder] = useState<SalesOrder | null>(null);
  const [warehouseDialogOpen, setWarehouseDialogOpen] = useState(false);
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>("");
  const [selectedLocation, setSelectedLocation] = useState<string>("");
  const [orderToInvoice, setOrderToInvoice] = useState<SalesOrder | null>(null);
  const [orderToConfirm, setOrderToConfirm] = useState<SalesOrder | null>(null);
  const [orderToCancel, setOrderToCancel] = useState<SalesOrder | null>(null);

  const { formatCurrency } = useCurrency();
  const router = useRouter();
  const convertToInvoice = useConvertToInvoice();
  const confirmOrder = useConfirmOrder();
  const createFrameJobOrder = useCreateFrameJobOrder();
  const cancelOrder = useCancelOrder();

  const { data, isLoading, error } = useSalesOrders({
    search,
    status: statusFilter as SalesOrderStatus | "all",
    page,
    limit: pageSize,
  });

  const orders = data?.data || [];
  const pagination = data?.pagination;

  const getStatusIcon = (status: SalesOrderStatus) => {
    switch (status) {
      case "draft":
        return <FileText className="h-4 w-4 text-gray-600" />;
      case "confirmed":
        return <CheckCircle className="h-4 w-4 text-blue-600" />;
      case "in_progress":
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case "shipped":
        return <Truck className="h-4 w-4 text-purple-600" />;
      case "delivered":
        return <Package className="h-4 w-4 text-green-600" />;
      case "invoiced":
        return <Receipt className="h-4 w-4 text-indigo-600" />;
      case "cancelled":
        return <XCircle className="h-4 w-4 text-red-600" />;
    }
  };

  const getStatusBadge = (status: SalesOrderStatus) => {
    switch (status) {
      case "draft":
        return <StatusText tone="muted">{t("draft")}</StatusText>;
      case "confirmed":
        return <StatusText tone="blue">{t("confirmed")}</StatusText>;
      case "in_progress":
        return <StatusText tone="yellow">{t("inProgress")}</StatusText>;
      case "shipped":
        return <StatusText tone="purple">{t("shipped")}</StatusText>;
      case "delivered":
        return <StatusText tone="green">{t("delivered")}</StatusText>;
      case "invoiced":
        return <StatusText tone="indigo">{t("invoiced")}</StatusText>;
      case "cancelled":
        return <StatusText tone="red">{t("cancelled")}</StatusText>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(locale, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const isOverdue = (expectedDeliveryDate: string, status: SalesOrderStatus) => {
    if (status === "delivered" || status === "cancelled" || status === "invoiced") return false;
    return new Date(expectedDeliveryDate) < new Date();
  };

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleEditOrder = (order: SalesOrder) => {
    setSelectedOrder(order);
    setOrderDialogMode("edit");
    setOrderDialogOpen(true);
  };

  const handleViewOrder = (order: SalesOrder) => {
    setSelectedOrder(order);
    setOrderDialogMode("view");
    setOrderDialogOpen(true);
  };

  const handleConvertToInvoice = (order: SalesOrder) => {
    setOrderToInvoice(order);
    setOrderToConfirm(null);
    setSelectedWarehouse(order.fulfillingWarehouseId ?? "");
    setSelectedLocation("");
    setWarehouseDialogOpen(true);
  };

  const handleCreateJobOrder = (order: SalesOrder) => {
    void handleConfirmJobOrderCreation(order);
  };

  const handleConfirmInvoiceConversion = async () => {
    if (!orderToInvoice || !selectedWarehouse) return;

    try {
      await convertToInvoice.mutateAsync({
        orderId: orderToInvoice.id,
        warehouseId: selectedWarehouse,
        locationId: selectedLocation || undefined,
      });
      toast.success(t("invoiceCreated"));
      setWarehouseDialogOpen(false);
      // Navigate to invoices page after conversion
      router.push("/sales/invoices");
    } catch (error) {
      toast.error(
        getTransactionEntryErrorMessage(error, tEntryErrors) ??
          (error instanceof Error && error.message ? error.message : t("invoiceCreateFailed"))
      );
    }
  };

  const handleConfirmJobOrderCreation = async (order: SalesOrder) => {
    try {
      const result = await createFrameJobOrder.mutateAsync(order.id);

      // A mixed order creates one job per billing mode. Name them, and land on
      // the list rather than silently hiding the second.
      const created = result.frameJobOrders ?? [];
      if (created.length > 1) {
        const codes = created
          .map(
            (job) =>
              `${job.jobOrderCode} (${
                job.billingMode === "chop_join" ? tJobOrder("chopJoin") : tJobOrder("framing")
              })`
          )
          .join(", ");
        toast.success(tJobOrder("createdMultiple", { count: created.length, codes }));
        router.push("/sales/frame-job-orders");
        return;
      }

      toast.success(tJobOrder("created"));
      router.push(`/sales/frame-job-orders/${result.frameJobOrder.id}`);
    } catch (error) {
      toast.error(
        getTransactionEntryErrorMessage(error, tEntryErrors) ??
          (error instanceof Error && error.message ? error.message : tJobOrder("createFailed"))
      );
    }
  };

  const handleConfirmOrder = async (order: SalesOrder) => {
    setOrderToConfirm(order);
    setOrderToInvoice(null);
    setSelectedWarehouse("");
    setSelectedLocation("");
    setWarehouseDialogOpen(true);
  };

  const handleConfirmOrderReservation = async () => {
    if (!orderToConfirm || !selectedWarehouse) return;
    try {
      await confirmOrder.mutateAsync({
        orderId: orderToConfirm.id,
        warehouseId: selectedWarehouse,
      });
      setWarehouseDialogOpen(false);
      setOrderToConfirm(null);
    } catch {
      // Error is handled by the mutation hook with toast
    }
  };

  const handleWarehouseDialogOpenChange = (open: boolean) => {
    setWarehouseDialogOpen(open);
    if (!open) {
      setOrderToConfirm(null);
      setOrderToInvoice(null);
      setSelectedWarehouse("");
      setSelectedLocation("");
    }
  };

  const handleConfirmCancelOrder = async () => {
    if (!orderToCancel) return;

    try {
      await cancelOrder.mutateAsync(orderToCancel.id);
      setOrderToCancel(null);
    } catch {
      // Error is handled by the mutation hook with toast
    }
  };

  const canCreateFrameJobOrder = (order: SalesOrder) =>
    !order.frameJobOrder &&
    order.hasFrameJobEligibleItems &&
    (order.status === "confirmed" || order.status === "in_progress" || order.status === "invoiced");

  const canCancelOrder = (order: SalesOrder) =>
    order.status !== "cancelled" && order.status !== "invoiced";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button asChild>
          <Link href="/sales/orders/create">
            <Plus className="mr-2 h-4 w-4" />
            {t("createOrder")}
          </Link>
        </Button>
      </div>

      <div className="space-y-4">
        <div className="mb-4 flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("searchPlaceholder")}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-8"
            />
          </div>
          <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
            <SelectTrigger className="w-[180px]">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue placeholder={tCommon("status")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{tCommon("allStatuses")}</SelectItem>
              <SelectItem value="draft">{t("draft")}</SelectItem>
              <SelectItem value="confirmed">{t("confirmed")}</SelectItem>
              <SelectItem value="in_progress">{t("inProgress")}</SelectItem>
              <SelectItem value="shipped">{t("shipped")}</SelectItem>
              <SelectItem value="delivered">{t("delivered")}</SelectItem>
              <SelectItem value="invoiced">{t("invoiced")}</SelectItem>
              <SelectItem value="cancelled">{t("cancelled")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="max-h-[calc(100vh-400px)] overflow-y-auto rounded-md border">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-background">
                <TableRow>
                  <TableHead>{t("orderNumber")}</TableHead>
                  <TableHead>{t("customer")}</TableHead>
                  <TableHead>{t("orderDate")}</TableHead>
                  <TableHead>{t("expectedDelivery")}</TableHead>
                  <TableHead className="text-right">{t("amount")}</TableHead>
                  <TableHead>{tCommon("status")}</TableHead>
                  <TableHead className="text-right">{tCommon("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...Array(10)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-4 w-4" />
                        <div className="flex-1">
                          <Skeleton className="mb-2 h-4 w-24" />
                          <Skeleton className="h-3 w-20" />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Skeleton className="mb-2 h-4 w-32" />
                      <Skeleton className="h-3 w-40" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell className="text-right">
                      <Skeleton className="mb-2 ml-auto h-4 w-24" />
                      <Skeleton className="ml-auto h-3 w-16" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-20" />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Skeleton className="h-8 w-16" />
                        <Skeleton className="h-8 w-16" />
                        <Skeleton className="h-8 w-8" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : error ? (
          <div className="py-8 text-center text-destructive">{t("loadError")}</div>
        ) : orders.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">{t("empty")}</div>
        ) : (
          <>
            <div className="max-h-[calc(100vh-400px)] overflow-y-auto rounded-md border">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-background">
                  <TableRow>
                    <TableHead>{t("orderNumber")}</TableHead>
                    <TableHead>{t("customer")}</TableHead>
                    <TableHead>{t("orderDate")}</TableHead>
                    <TableHead>{t("expectedDelivery")}</TableHead>
                    <TableHead className="text-right">{t("amount")}</TableHead>
                    <TableHead>{tCommon("status")}</TableHead>
                    <TableHead className="text-right">{tCommon("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow
                      key={order.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => handleViewOrder(order)}
                    >
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(order.status)}
                          <div>
                            <div>{order.orderNumber}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{order.customerName}</div>
                        <div className="text-xs text-muted-foreground">{order.customerEmail}</div>
                      </TableCell>
                      <TableCell>{formatDate(order.orderDate)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {formatDate(order.expectedDeliveryDate)}
                          {isOverdue(order.expectedDeliveryDate, order.status) && (
                            <Badge variant="secondary" className="bg-red-100 text-xs text-red-800">
                              {t("overdue")}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="font-medium">{formatCurrency(order.totalAmount)}</div>
                        <div className="text-xs text-muted-foreground">
                          {t("itemsCount", { count: String(order.lineItems.length) })}
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(order.status)}</TableCell>
                      <TableCell className="text-right">
                        <div
                          className="flex justify-end gap-2"
                          onClick={(event) => event.stopPropagation()}
                        >
                          {order.status === "draft" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 px-2"
                              onClick={() => handleEditOrder(order)}
                            >
                              <Pencil className="mr-2 h-4 w-4" />
                              <span>{tCommon("edit")}</span>
                            </Button>
                          )}
                          {order.status === "draft" && (
                            <Button
                              variant="default"
                              size="sm"
                              className="h-8 bg-green-600 px-2 hover:bg-green-700"
                              onClick={() => handleConfirmOrder(order)}
                              disabled={confirmOrder.isPending}
                            >
                              <CheckCircle className="mr-2 h-4 w-4" />
                              {t("confirm")}
                            </Button>
                          )}
                          {(order.status === "confirmed" || order.status === "in_progress") && (
                            <Button
                              variant="default"
                              size="sm"
                              className="h-8 px-2"
                              onClick={() => handleConvertToInvoice(order)}
                              disabled={convertToInvoice.isPending}
                            >
                              <Receipt className="mr-2 h-4 w-4" />
                              {t("invoice")}
                            </Button>
                          )}
                          {canCreateFrameJobOrder(order) ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 px-2"
                              onClick={() => handleCreateJobOrder(order)}
                              disabled={createFrameJobOrder.isPending}
                            >
                              <ClipboardList className="mr-2 h-4 w-4" />
                              <span>{t("createJobOrder")}</span>
                            </Button>
                          ) : null}
                          {order.frameJobOrder ? (
                            <Button variant="outline" size="sm" className="h-8 px-2" asChild>
                              <Link href={`/sales/frame-job-orders/${order.frameJobOrder.id}`}>
                                <ClipboardList className="mr-2 h-4 w-4" />
                                <span>{t("viewJobOrder")}</span>
                              </Link>
                            </Button>
                          ) : null}
                          {canCancelOrder(order) ? (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  aria-label={t("moreActions")}
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onClick={() => setOrderToCancel(order)}
                                >
                                  <XCircle className="mr-2 h-4 w-4" />
                                  <span>{t("cancelOrder")}</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {pagination && pagination.total > 0 && (
              <div className="mt-4">
                <DataTablePagination
                  currentPage={page}
                  totalPages={pagination.totalPages}
                  pageSize={pageSize}
                  totalItems={pagination.total}
                  onPageChange={setPage}
                  onPageSizeChange={setPageSize}
                />
              </div>
            )}
          </>
        )}
      </div>

      {selectedOrder && (
        <SalesOrderFormDialog
          open={orderDialogOpen}
          onOpenChange={(open) => {
            setOrderDialogOpen(open);
            if (!open) setSelectedOrder(null);
          }}
          salesOrder={selectedOrder}
          initialMode={orderDialogMode}
        />
      )}

      <Dialog open={warehouseDialogOpen} onOpenChange={handleWarehouseDialogOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {orderToInvoice ? t("reservedWarehouseTitle") : t("selectWarehouseTitle")}
            </DialogTitle>
            <DialogDescription>
              {orderToConfirm
                ? t("selectConfirmationWarehouseDescription")
                : orderToInvoice
                  ? t("reservedWarehouseDescription")
                  : t("selectWarehouseDescription")}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <WarehouseSelect
              value={selectedWarehouse}
              onValueChange={(value) => {
                setSelectedWarehouse(value);
                setSelectedLocation("");
              }}
              scope="current_business_unit"
              selectedOption={
                orderToInvoice?.fulfillingWarehouseId
                  ? {
                      id: orderToInvoice.fulfillingWarehouseId,
                      code: orderToInvoice.fulfillingWarehouseCode ?? "",
                      name: orderToInvoice.fulfillingWarehouseName ?? "",
                      isActive: true,
                    }
                  : null
              }
              disabled={Boolean(orderToInvoice)}
            />
          </div>
          {!orderToConfirm ? (
            <div className="pb-2">
              <WarehouseLocationSelect
                warehouseId={selectedWarehouse}
                value={selectedLocation}
                onValueChange={setSelectedLocation}
                allowNone
                storableOnly
              />
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => handleWarehouseDialogOpenChange(false)}>
              {tCommon("cancel")}
            </Button>
            <Button
              onClick={
                orderToConfirm ? handleConfirmOrderReservation : handleConfirmInvoiceConversion
              }
              disabled={!selectedWarehouse || confirmOrder.isPending || convertToInvoice.isPending}
            >
              {orderToConfirm
                ? confirmOrder.isPending
                  ? t("confirming")
                  : t("confirm")
                : convertToInvoice.isPending
                  ? t("converting")
                  : t("createInvoice")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!orderToCancel} onOpenChange={(open) => !open && setOrderToCancel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("cancelTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("cancelDescription", {
                number: orderToCancel?.orderNumber || "",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmCancelOrder}
              disabled={cancelOrder.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {cancelOrder.isPending ? t("cancelling") : t("confirmCancel")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
