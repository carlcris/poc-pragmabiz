"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { CircleCheck, CircleMinus, MoreVertical, Pencil } from "lucide-react";
import { EditGuard } from "@/components/permissions/PermissionGuard";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RESOURCES } from "@/constants/resources";
import type { ItemInventoryRow } from "@/types/item-inventory";

type InventoryItemActionsMenuProps = {
  item: ItemInventoryRow;
  onEditItem?: (item: ItemInventoryRow) => void;
  onChangeActivation: (item: ItemInventoryRow, trigger: HTMLButtonElement | null) => void;
  isActivationPending: boolean;
};

export function InventoryItemActionsMenu({
  item,
  onEditItem,
  onChangeActivation,
  isActivationPending,
}: InventoryItemActionsMenuProps) {
  const t = useTranslations("itemsPage");
  const tCommon = useTranslations("common");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isInactive = item.status === "discontinued";
  const ActivationIcon = isInactive ? CircleCheck : CircleMinus;

  return (
    <EditGuard resource={RESOURCES.ITEMS}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={triggerRef}
            variant={onEditItem ? "ghost" : "outline"}
            size="sm"
            className={onEditItem ? "-mr-2.5 -mt-1.5 h-11 w-11 shrink-0 p-0" : "h-8 w-8 p-0"}
            aria-label={t("moreActions")}
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={onEditItem ? "w-44" : undefined}>
          {onEditItem && (
            <DropdownMenuItem className="min-h-11" onSelect={() => onEditItem(item)}>
              <Pencil className="h-4 w-4" />
              <span>{tCommon("edit")}</span>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className={onEditItem ? "min-h-11" : undefined}
            onSelect={() => onChangeActivation(item, triggerRef.current)}
            disabled={isActivationPending}
          >
            <ActivationIcon className="h-4 w-4" />
            <span>{tCommon(isInactive ? "activate" : "deactivate")}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </EditGuard>
  );
}
