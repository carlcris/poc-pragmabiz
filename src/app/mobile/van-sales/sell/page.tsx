"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { MobileHeader } from "@/components/mobile/MobileHeader";
import { CustomerSearchDialog } from "@/components/mobile/CustomerSearchDialog";
import { QuickCustomerForm } from "@/components/mobile/QuickCustomerForm";
import { MobileItemCard } from "@/components/mobile/MobileItemCard";
import { MobileAlert } from "@/components/mobile/MobileAlert";
import { MobilePaymentDialog } from "@/components/mobile/MobilePaymentDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  AlertCircle,
  UserPlus,
  DollarSign,
  User,
  Phone,
  ChevronRight,
  Percent,
} from "lucide-react";
import { useUserVanWarehouse, useVanItems } from "@/hooks/useVanWarehouse";
import type { VanItemOption } from "@/types/van-item-options";
import type { VanSalePaymentMethod } from "@/types/van-sale";
import { useCreateVanSale } from "@/hooks/useCreateVanSale";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { DataTablePagination } from "@/components/shared/DataTablePagination";
import { getTransactionEntryErrorMessage } from "@/lib/transaction-entry-error-message";
import type { Customer } from "@/types/customer";

type CartItem = {
  itemId: string;
  itemCode: string;
  itemName: string;
  unitPrice: number;
  quantity: number;
  uomId: string;
  uomName: string;
  availableStock: number;
  discount: number; // Discount percentage
};

type MobileItem = {
  itemId: string;
  itemCode: string;
  itemName: string;
  unitPrice: number;
  availableStock: number;
  uomName: string;
  categoryName?: string;
};

type PaymentInput = {
  method: VanSalePaymentMethod;
  amount: number;
  reference?: string;
};

export default function SellPage() {
  const tEntryErrors = useTranslations("transactionEntryErrors");
  const tCatalog = useTranslations("vanSalesItemPicker");
  const { data: vanData, isLoading: vanLoading } = useUserVanWarehouse();
  const createSale = useCreateVanSale(vanData?.employeeId);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [itemPage, setItemPage] = useState(1);
  const debouncedSearch = useDebouncedValue(searchTerm.trim());
  const {
    data: itemsData,
    isLoading: itemsLoading,
    isError: itemsError,
    refetch: reloadItems,
  } = useVanItems(vanData?.vanWarehouseId, debouncedSearch, itemPage);
  const [showCustomerDialog, setShowCustomerDialog] = useState(false);
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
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

  const vanName = vanData?.vanWarehouse?.name || "No Van Assigned";
  const driverName = vanData?.fullName || "Driver";

  const items = itemsData?.data ?? [];
  const pagination = itemsData?.pagination;

  useEffect(() => {
    if (pagination?.page === itemPage && itemPage > Math.max(1, pagination.totalPages)) {
      setItemPage(Math.max(1, pagination.totalPages));
    }
  }, [itemPage, pagination]);

  const changeItemSearch = (value: string) => {
    setSearchTerm(value);
    setItemPage(1);
  };

  // Calculate totals with discount
  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const totalDiscount = cart.reduce((sum, item) => {
    const itemSubtotal = item.unitPrice * item.quantity;
    return sum + (itemSubtotal * item.discount) / 100;
  }, 0);
  const taxableAmount = subtotal - totalDiscount;
  const tax = taxableAmount * 0.12; // 12% VAT
  const total = taxableAmount + tax;

  const addToCart = (item: VanItemOption) => {
    // Check if item has stock available
    if (!item.availableStock || item.availableStock <= 0) {
      setAlertState({
        open: true,
        title: "Out of Stock",
        description: `${item.itemName} is currently out of stock`,
        variant: "warning",
      });
      return;
    }

    const existingItem = cart.find((ci) => ci.itemId === item.itemId);
    if (existingItem) {
      // Check if we can add one more
      if (existingItem.quantity + 1 > item.availableStock) {
        setAlertState({
          open: true,
          title: "Insufficient Stock",
          description: `Only ${item.availableStock} ${item.uomName} available in stock`,
          variant: "warning",
        });
        return;
      }
      updateQuantity(item.itemId, existingItem.quantity + 1);
    } else {
      setCart([
        ...cart,
        {
          itemId: item.itemId,
          itemCode: item.itemCode,
          itemName: item.itemName,
          unitPrice: item.unitPrice || 0,
          quantity: 1,
          uomId: item.uomId,
          uomName: item.uomName,
          availableStock: item.availableStock || 0,
          discount: 0,
        },
      ]);
    }
    // Clear search box after adding item
    changeItemSearch("");
  };

  const handleAddToCart = (item: MobileItem) => {
    const fullItem = items.find((candidate) => candidate.itemId === item.itemId);
    if (fullItem) {
      addToCart(fullItem);
    }
  };

  const updateQuantity = (itemId: string, newQuantity: number) => {
    const item = cart.find((ci) => ci.itemId === itemId);
    if (!item) return;

    if (newQuantity > item.availableStock) {
      setAlertState({
        open: true,
        title: "Insufficient Stock",
        description: `Only ${item.availableStock} ${item.uomName} available in stock`,
        variant: "warning",
      });
      return;
    }

    if (newQuantity <= 0) {
      removeFromCart(itemId);
    } else {
      setCart(cart.map((ci) => (ci.itemId === itemId ? { ...ci, quantity: newQuantity } : ci)));
    }
  };

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter((ci) => ci.itemId !== itemId));
  };

  const updateDiscount = (itemId: string, discount: number) => {
    const validDiscount = Math.max(0, Math.min(100, discount)); // Clamp between 0-100
    setCart(cart.map((ci) => (ci.itemId === itemId ? { ...ci, discount: validDiscount } : ci)));
  };

  const handleCheckout = () => {
    if (!selectedCustomer) {
      setAlertState({
        open: true,
        title: "Customer Required",
        description: "Please select a customer before checking out",
        variant: "warning",
      });
      return;
    }
    if (cart.length === 0) {
      setAlertState({
        open: true,
        title: "Empty Cart",
        description: "Please add items to cart before checking out",
        variant: "warning",
      });
      return;
    }
    if (!vanData?.vanWarehouseId) {
      setAlertState({
        open: true,
        title: "No Van Assigned",
        description: "No van warehouse assigned to your account",
        variant: "destructive",
      });
      return;
    }

    // Open payment dialog
    setShowPaymentDialog(true);
  };

  const handleProcessPayment = async (payments: PaymentInput[]) => {
    if (createSale.isPending || !selectedCustomer || !vanData?.vanWarehouseId) return;

    try {
      // Prepare payment data for complete workflow
      const result = await createSale.mutateAsync({
        customerId: selectedCustomer.id,
        warehouseId: vanData.vanWarehouseId,
        lineItems: cart.map((item) => ({
          itemId: item.itemId,
          description: item.itemName,
          quantity: item.quantity,
          uomId: item.uomId,
          unitPrice: item.unitPrice,
          discount: item.discount,
        })),
        payments: payments.map((p) => ({
          paymentMethod: p.method,
          amount: p.amount,
          reference: p.reference || undefined,
        })),
        notes: "Van sales transaction",
      });

      // Clear cart and customer after successful payment
      setCart([]);
      setSelectedCustomer(null);
      changeItemSearch("");
      setShowPaymentDialog(false);

      const paymentSummary = result.data.payments
        .map((p) => `${p.method}: ₱${p.amount.toFixed(2)}`)
        .join("\n");

      setAlertState({
        open: true,
        title: "Payment Successful!",
        description: `Order: ${result.data.orderNumber}\nInvoice: ${result.data.invoiceNumber}\n\nPayments:\n${paymentSummary}\n\nTotal: ₱${result.data.totalAmount.toFixed(2)}`,
        variant: "success",
      });
    } catch (error) {
      setAlertState({
        open: true,
        title: "Payment Failed",
        description:
          getTransactionEntryErrorMessage(error, tEntryErrors) ??
          (error instanceof Error ? error.message : "Unknown error occurred"),
        variant: "destructive",
      });
    }
  };

  if (!vanLoading && !vanData?.vanWarehouseId) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader title="Quick Sell" />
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
        title="Quick Sell"
        subtitle="Add items to cart"
        vanName={vanName}
        driverName={driverName}
        showLogout={true}
      />

      <div className="space-y-4 p-4">
        {/* Customer Selection - Redesigned */}
        <Card
          className={`cursor-pointer transition-all duration-200 ${
            selectedCustomer
              ? "border-primary bg-primary/5"
              : "border-2 border-dashed hover:border-primary hover:bg-primary/5"
          }`}
          onClick={() => setShowCustomerDialog(true)}
        >
          <CardContent className="p-4">
            {selectedCustomer ? (
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <User className="h-7 w-7 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-xs font-medium uppercase tracking-wide text-primary">
                      Customer
                    </span>
                  </div>
                  <h3 className="truncate text-lg font-semibold">{selectedCustomer.name}</h3>
                  {selectedCustomer.phone && (
                    <div className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Phone className="h-3.5 w-3.5" />
                      <span>{selectedCustomer.phone}</span>
                    </div>
                  )}
                  {selectedCustomer.billingAddress && (
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                      {selectedCustomer.billingAddress}
                    </p>
                  )}
                </div>
                <div className="flex-shrink-0">
                  <div className="flex flex-col items-center gap-1">
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="text-xs font-medium text-primary">Change</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4 py-3">
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-gray-100">
                  <UserPlus className="h-7 w-7 text-gray-400" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-700">Select Customer</h3>
                  <p className="text-sm text-muted-foreground">Tap to choose or create customer</p>
                </div>
                <div className="flex-shrink-0">
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Item Search */}
        <Card>
          <CardContent className="pt-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search items..."
                value={searchTerm}
                onChange={(e) => changeItemSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </CardContent>
        </Card>

        {/* Item List */}
        {itemsError ? (
          <Alert variant="destructive">
            <AlertDescription className="flex flex-wrap items-center gap-3">
              {tCatalog("loadFailed")}
              <Button variant="outline" size="sm" onClick={() => void reloadItems()}>
                {tCatalog("retry")}
              </Button>
            </AlertDescription>
          </Alert>
        ) : itemsLoading ? (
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
            {items.map((item) => (
              <MobileItemCard
                key={item.itemId}
                item={item}
                onAddToCart={handleAddToCart}
                inCart={cart.some((ci) => ci.itemId === item.itemId)}
              />
            ))}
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

        {/* Cart Summary */}
        {cart.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Cart ({cart.length} items)</CardTitle>
                <ShoppingCart className="h-5 w-5 text-gray-400" />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {cart.map((item) => {
                const itemSubtotal = item.unitPrice * item.quantity;
                const discountAmount = (itemSubtotal * item.discount) / 100;
                const itemTotal = itemSubtotal - discountAmount;

                return (
                  <div key={item.itemId} className="space-y-2 rounded-lg bg-gray-50 p-3">
                    {/* Item Header */}
                    <div className="flex items-start gap-3">
                      <div className="flex-1">
                        <p className="text-sm font-medium">{item.itemName}</p>
                        <p className="text-xs text-gray-500">
                          ₱{item.unitPrice.toFixed(2)} / {item.uomName}
                        </p>
                        <p className="mt-1 text-xs text-gray-600">
                          Stock: {item.availableStock} {item.uomName}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 flex-shrink-0 p-0 text-red-500"
                        onClick={() => removeFromCart(item.itemId)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    {/* Quantity and Discount Controls */}
                    <div className="flex items-center gap-2">
                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 w-8 p-0"
                          onClick={() => updateQuantity(item.itemId, item.quantity - 1)}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <Input
                          type="number"
                          min="1"
                          max={item.availableStock}
                          value={item.quantity}
                          onChange={(e) =>
                            updateQuantity(item.itemId, parseInt(e.target.value) || 0)
                          }
                          className="h-8 w-16 p-0 text-center font-medium"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 w-8 p-0"
                          onClick={() => updateQuantity(item.itemId, item.quantity + 1)}
                          disabled={item.quantity >= item.availableStock}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Discount Input */}
                      <div className="flex flex-1 items-center gap-1">
                        <Percent className="h-4 w-4 text-gray-400" />
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={item.discount || ""}
                          onChange={(e) =>
                            updateDiscount(item.itemId, parseFloat(e.target.value) || 0)
                          }
                          placeholder="0"
                          className="h-8 text-center"
                        />
                      </div>

                      {/* Line Total */}
                      <div className="flex-shrink-0 text-right">
                        {item.discount > 0 ? (
                          <div>
                            <p className="text-xs text-gray-500 line-through">
                              ₱{itemSubtotal.toFixed(2)}
                            </p>
                            <p className="text-sm font-bold text-green-600">
                              ₱{itemTotal.toFixed(2)}
                            </p>
                          </div>
                        ) : (
                          <p className="text-sm font-bold">₱{itemTotal.toFixed(2)}</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Totals */}
              <div className="space-y-2 border-t pt-3">
                <div className="flex justify-between text-sm">
                  <span>Subtotal</span>
                  <span>₱{subtotal.toFixed(2)}</span>
                </div>
                {totalDiscount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount</span>
                    <span>-₱{totalDiscount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span>Tax (12%)</span>
                  <span>₱{tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t pt-2 text-lg font-bold">
                  <span>Total</span>
                  <span>₱{total.toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Button */}
              <Button
                className="w-full"
                size="lg"
                onClick={handleCheckout}
                disabled={!selectedCustomer || cart.length === 0}
              >
                <DollarSign className="mr-2 h-5 w-5" />
                Proceed to Payment
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {cart.length === 0 && items.length === 0 && !itemsLoading && !itemsError && (
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-3 text-center">
                <ShoppingCart className="mx-auto h-16 w-16 text-gray-300" />
                <h3 className="text-lg font-semibold text-gray-700">{tCatalog("empty")}</h3>
                <p className="text-sm text-gray-500">
                  {tCatalog(searchTerm ? "noMatches" : "noAvailableItems")}
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Dialogs */}
      <CustomerSearchDialog
        open={showCustomerDialog}
        onOpenChange={setShowCustomerDialog}
        onSelectCustomer={(customer) => {
          setSelectedCustomer(customer);
          setShowCustomerDialog(false);
        }}
        onCreateNew={() => {
          setShowCustomerDialog(false);
          setShowCustomerForm(true);
        }}
      />

      <QuickCustomerForm
        open={showCustomerForm}
        onOpenChange={setShowCustomerForm}
        onCustomerCreated={(customer) => {
          setSelectedCustomer(customer);
          setShowCustomerForm(false);
        }}
      />

      <MobilePaymentDialog
        open={showPaymentDialog}
        onOpenChange={setShowPaymentDialog}
        totalAmount={total}
        onConfirm={handleProcessPayment}
        isProcessing={createSale.isPending}
      />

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
