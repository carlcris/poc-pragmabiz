"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { XCircle } from "lucide-react";
import { AsyncSearchCombobox } from "@/components/shared/AsyncSearchCombobox";
import { Button } from "@/components/ui/button";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useSuppliers } from "@/hooks/useSuppliers";
import type { Supplier } from "@/types/supplier";

const SUPPLIER_OPTION_LIMIT = 10;

type LoadListSupplierFilterProps = {
  selectedSupplier: Supplier | null;
  onSupplierChange: (supplier: Supplier | null) => void;
};

/** Supplier filter that searches suppliers on the server, one bounded page at a time. */
export function LoadListSupplierFilter({
  selectedSupplier,
  onSupplierChange,
}: LoadListSupplierFilterProps) {
  const t = useTranslations("loadListsPage");
  const [supplierSearch, setSupplierSearch] = useState("");
  const debouncedSupplierSearch = useDebouncedValue(supplierSearch.trim(), 300);
  const { data: suppliersData, isLoading } = useSuppliers({
    page: 1,
    limit: SUPPLIER_OPTION_LIMIT,
    search: debouncedSupplierSearch || undefined,
    sort: "name",
  });
  const suppliers = suppliersData?.data ?? [];

  return (
    <div className="flex w-full min-w-0 gap-2 sm:w-56">
      <AsyncSearchCombobox
        value={selectedSupplier?.id ?? ""}
        onValueChange={(value) => {
          const supplier =
            suppliers.find((option) => option.id === value) ??
            (selectedSupplier?.id === value ? selectedSupplier : null);
          onSupplierChange(supplier);
        }}
        searchValue={supplierSearch}
        onSearchValueChange={setSupplierSearch}
        options={suppliers}
        selectedOption={selectedSupplier}
        getOptionValue={(supplier) => supplier.id}
        getOptionLabel={(supplier) => supplier.name}
        getOptionSearchValue={(supplier) => `${supplier.code} ${supplier.name}`}
        placeholder={t("allSuppliers")}
        searchPlaceholder={t("searchSupplier")}
        emptyMessage={t("noSuppliersFound")}
        loadingMessage={t("loadingSuppliers")}
        isLoading={isLoading}
        buttonClassName="h-10"
      />
      {selectedSupplier && (
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="shrink-0"
          aria-label={t("clearSupplier")}
          onClick={() => {
            onSupplierChange(null);
            setSupplierSearch("");
          }}
        >
          <XCircle aria-hidden="true" className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
