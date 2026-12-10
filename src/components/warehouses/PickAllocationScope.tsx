"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { WarehouseLocationSelect } from "./WarehouseLocationSelect";
import { Label } from "@/components/ui/label";
import type { DeliveryNoteWarehouse } from "@/types/delivery-note";
import type { CreatePickListPayload } from "@/types/pick-list";

type LocationScopes = NonNullable<CreatePickListPayload["locationScopes"]>;

type PickAllocationScopeProps = {
  warehouses: DeliveryNoteWarehouse[];
  value: LocationScopes;
  onValueChange: (value: LocationScopes) => void;
  disabled?: boolean;
};

export function PickAllocationScope({
  warehouses,
  value,
  onValueChange,
  disabled,
}: PickAllocationScopeProps) {
  const t = useTranslations("pickAllocationScope");
  const id = useId();
  if (warehouses.length === 0) return null;

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{t("title")}</legend>
      {warehouses.map((warehouse) => {
        const triggerId = `${id}-${warehouse.id}`;
        return (
          <div key={warehouse.id} className="space-y-1">
            <Label htmlFor={triggerId} className={warehouses.length === 1 ? "sr-only" : undefined}>
              {warehouse.warehouse_code} – {warehouse.warehouse_name}
            </Label>
            <WarehouseLocationSelect
              warehouseId={warehouse.id}
              value={value.find((scope) => scope.warehouseId === warehouse.id)?.locationId ?? ""}
              onValueChange={(locationId) => {
                const remaining = value.filter((scope) => scope.warehouseId !== warehouse.id);
                onValueChange(
                  locationId ? [...remaining, { warehouseId: warehouse.id, locationId }] : remaining
                );
              }}
              triggerId={triggerId}
              describedBy={`${id}-description`}
              allowNone
              disabled={disabled}
            />
          </div>
        );
      })}
      <p id={`${id}-description`} className="text-sm text-muted-foreground">
        {t("description")}
      </p>
    </fieldset>
  );
}
