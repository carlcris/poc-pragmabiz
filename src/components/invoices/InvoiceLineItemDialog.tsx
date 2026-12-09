"use client";

import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { z } from "zod";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { AsyncSearchCombobox } from "@/components/shared/AsyncSearchCombobox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { Textarea } from "@/components/ui/textarea";
import { useItem, useItems } from "@/hooks/useItems";
import { useResolvedCustomerPricing } from "@/hooks/useCustomerPricing";
import { useCurrency } from "@/hooks/useCurrency";
import { createInvoiceLineItemSchema, invoiceLineItemSchema } from "@/lib/validations/invoice";
import {
  getDefaultPriceTierCode,
  getItemPriceTierOptions,
  resolvePriceTierSelection,
} from "@/lib/pricing/itemPriceTiers";

export type LineItemFormValues = z.output<typeof invoiceLineItemSchema> & {
  lineTotal?: number;
};

type InvoiceLineItemDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (item: LineItemFormValues) => void;
  item?: LineItemFormValues | null;
  mode?: "add" | "edit";
  customerId?: string;
};

export function InvoiceLineItemDialog({
  open,
  onOpenChange,
  onSave,
  item,
  mode = "add",
  customerId,
}: InvoiceLineItemDialogProps) {
  const t = useTranslations("invoiceLineItemDialog");
  const [itemSearch, setItemSearch] = useState("");
  const [pendingCustomerPriceItemId, setPendingCustomerPriceItemId] = useState<string | null>(null);
  const debouncedItemSearch = useDebouncedValue(itemSearch.trim());
  const { data: itemsData, isLoading: isItemsLoading } = useItems({
    search: debouncedItemSearch || undefined,
    isActive: true,
    limit: 5,
  });
  const items = itemsData?.data || [];
  const { formatCurrency } = useCurrency();
  const lineItemSchema = createInvoiceLineItemSchema((key) => t(key));
  type LineItemFormInput = z.input<typeof lineItemSchema>;

  const form = useForm<LineItemFormInput>({
    resolver: zodResolver(lineItemSchema),
    defaultValues: {
      itemId: "",
      itemCode: "",
      itemName: "",
      description: "",
      quantity: 1,
      pricingTier: "",
      pricingTierName: "",
      unitPrice: 0,
      uomId: "",
      uomCode: "",
      discount: 0,
      taxRate: 0,
    },
  });
  const selectedItemId = form.watch("itemId");
  const { data: selectedItemResponse } = useItem(selectedItemId);
  const selectedItem =
    items.find((entry) => entry.id === selectedItemId) ?? selectedItemResponse?.data ?? null;
  const { data: resolvedCustomerPricing } = useResolvedCustomerPricing({
    customerId,
    itemIds: selectedItemId ? [selectedItemId] : [],
    enabled: open,
  });
  const resolvedPriceTiers = resolvedCustomerPricing?.data.find(
    (entry) => entry.itemId === selectedItemId
  )?.priceTiers;
  const pricingItem = useMemo(
    () =>
      selectedItem && resolvedPriceTiers
        ? { ...selectedItem, priceTiers: resolvedPriceTiers }
        : selectedItem,
    [resolvedPriceTiers, selectedItem]
  );

  useEffect(() => {
    if (open && item) {
      form.reset(item);
    } else if (open) {
      form.reset({
        itemId: "",
        itemCode: "",
        itemName: "",
        description: "",
        quantity: 1,
        pricingTier: "",
        pricingTierName: "",
        unitPrice: 0,
        uomId: "",
        uomCode: "",
        discount: 0,
        taxRate: 0,
      });
    }
  }, [open, item, form]);

  const handleItemSelect = (itemId: string) => {
    const selectedItem = items.find((entry) => entry.id === itemId);
    if (!selectedItem) return;

    form.setValue("itemId", selectedItem.id);
    form.setValue("itemCode", selectedItem.code);
    form.setValue("itemName", selectedItem.name);
    const itemDescription = "description" in selectedItem ? selectedItem.description : "";
    const priceSelection = resolvePriceTierSelection(selectedItem);
    form.setValue("description", itemDescription);
    form.setValue("pricingTier", priceSelection.priceTier);
    form.setValue("pricingTierName", priceSelection.priceTierName);
    form.setValue("unitPrice", priceSelection.price);
    form.setValue("uomId", selectedItem.uomId);
    form.setValue("uomCode", selectedItem.uom);
    setPendingCustomerPriceItemId(customerId ? selectedItem.id : null);
  };

  const handlePricingTierChange = (priceTier: string) => {
    if (!pricingItem) return;
    const priceSelection = resolvePriceTierSelection(pricingItem, priceTier);
    form.setValue("pricingTier", priceSelection.priceTier);
    form.setValue("pricingTierName", priceSelection.priceTierName);
    form.setValue("unitPrice", priceSelection.price);
  };

  const onSubmit = (data: LineItemFormInput) => {
    const parsed = lineItemSchema.parse(data);
    onSave({
      ...parsed,
      lineTotal,
    });
    onOpenChange(false);
  };

  const quantity = form.watch("quantity");
  const unitPrice = form.watch("unitPrice");
  const discount = form.watch("discount");
  const taxRate = form.watch("taxRate");
  const priceTierOptions = pricingItem ? getItemPriceTierOptions(pricingItem) : [];
  const selectedPricingTier =
    form.watch("pricingTier") || (pricingItem ? getDefaultPriceTierCode(pricingItem) : undefined);

  useEffect(() => {
    if (!pricingItem || !resolvedPriceTiers || pendingCustomerPriceItemId !== selectedItemId) {
      return;
    }

    const priceSelection = resolvePriceTierSelection(
      pricingItem,
      form.getValues("pricingTier")
    );
    form.setValue("pricingTier", priceSelection.priceTier);
    form.setValue("pricingTierName", priceSelection.priceTierName);
    form.setValue("unitPrice", priceSelection.price);
    setPendingCustomerPriceItemId(null);
  }, [form, pendingCustomerPriceItemId, pricingItem, resolvedPriceTiers, selectedItemId]);
  const lineSubtotal = (quantity || 0) * (unitPrice || 0);
  const discountAmount = (lineSubtotal * (discount || 0)) / 100;
  const taxableAmount = lineSubtotal - discountAmount;
  const taxAmount = (taxableAmount * (taxRate || 0)) / 100;
  const lineTotal = taxableAmount + taxAmount;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? t("editTitle") : t("createTitle")}</DialogTitle>
          <DialogDescription>
            {mode === "edit" ? t("editDescription") : t("createDescription")}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="itemId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("item")} *</FormLabel>
                  <FormControl>
                    <AsyncSearchCombobox
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value);
                        handleItemSelect(value);
                      }}
                      searchValue={itemSearch}
                      onSearchValueChange={setItemSearch}
                      options={items}
                      selectedOption={selectedItem}
                      includeSelectedOptionInList={false}
                      getOptionValue={(entry) => entry.id}
                      getOptionLabel={(entry) => `${entry.code} - ${entry.name}`}
                      getOptionSearchValue={(entry) => `${entry.code} ${entry.name}`}
                      placeholder={t("selectItem")}
                      searchPlaceholder={t("selectItem")}
                      emptyMessage={t("selectItem")}
                      isLoading={isItemsLoading}
                      renderOption={(entry, selected) => (
                        <div className="flex items-center gap-2">
                          <Check className={`h-4 w-4 ${selected ? "opacity-100" : "opacity-0"}`} />
                          <span>
                            {entry.code} - {entry.name}
                          </span>
                        </div>
                      )}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("description")}</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={2} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="pricingTier"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("pricingTier")}</FormLabel>
                    <Select
                      value={field.value || selectedPricingTier}
                      onValueChange={(value) => {
                        field.onChange(value);
                        handlePricingTierChange(value);
                      }}
                      disabled={!selectedItem || priceTierOptions.length === 0}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t("selectPricingTier")} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {priceTierOptions.map((priceTier) => (
                          <SelectItem key={priceTier.priceTier} value={priceTier.priceTier}>
                            {priceTier.priceTier.toUpperCase()} ({formatCurrency(priceTier.price)})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("quantity")} *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="discount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("discountRate")}</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="taxRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("taxRate")}</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="rounded-lg bg-muted p-4">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>{t("subtotal")}:</span>
                  <span className="font-medium">{formatCurrency(lineSubtotal)}</span>
                </div>
                <div className="flex justify-between text-red-600">
                  <span>{t("discount")}:</span>
                  <span className="font-medium">-{formatCurrency(discountAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{t("tax")}:</span>
                  <span className="font-medium">{formatCurrency(taxAmount)}</span>
                </div>
                <div className="flex justify-between border-t pt-2 text-lg font-bold">
                  <span>{t("lineTotal")}:</span>
                  <span>{formatCurrency(lineTotal)}</span>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {t("cancel")}
              </Button>
              <Button type="submit">{mode === "edit" ? t("updateItem") : t("addItem")}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
