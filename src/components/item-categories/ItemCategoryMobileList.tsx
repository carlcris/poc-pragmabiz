"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { MoreVertical, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusText } from "@/components/shared/StatusText";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ItemCategoryWithExpiration } from "@/types/item-category";

/** One category with its display-ready shelf life and last-updated date. */
export type ItemCategoryListRow = {
  category: ItemCategoryWithExpiration;
  shelfLife: string;
  hasExpiration: boolean;
  lastUpdated: string;
};

type ItemCategoryMobileListProps = {
  rows: ItemCategoryListRow[];
  canEdit: boolean;
  /** `trigger` is the row's menu button, which should get focus back when editing ends. */
  onEdit: (category: ItemCategoryWithExpiration, trigger: HTMLElement | null) => void;
};

/**
 * Phone layout of the item categories list: one stacked row per category with the same
 * fields as the table, and Edit in the row menu.
 */
export function ItemCategoryMobileList({ rows, canEdit, onEdit }: ItemCategoryMobileListProps) {
  const t = useTranslations("itemCategoriesPage");
  const common = useTranslations("common");
  const menuTriggers = useRef(new Map<string, HTMLButtonElement>());

  return (
    <ul className="border-t">
      {rows.map(({ category, shelfLife, hasExpiration, lastUpdated }) => (
        <li key={category.id} className="flex flex-col gap-2.5 border-b py-3">
          <div className="flex items-start gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="break-words text-sm font-semibold">{category.name}</span>
              <span className="text-xs tracking-wide text-muted-foreground">{category.code}</span>
              {category.description ? (
                <p className="mt-1 line-clamp-2 break-words text-sm text-muted-foreground">
                  {category.description}
                </p>
              ) : null}
            </div>
            {canEdit ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    ref={(button) => {
                      if (button) menuTriggers.current.set(category.id, button);
                      else menuTriggers.current.delete(category.id);
                    }}
                    variant="ghost"
                    className="-mr-2.5 -mt-1.5 h-11 w-11 shrink-0 p-0"
                    aria-label={t("moreActionsFor", { name: category.name })}
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuItem className="min-h-11" onClick={() => onEdit(category, menuTriggers.current.get(category.id) ?? null)}>
                    <Pencil className="h-4 w-4" />
                    <span>{common("edit")}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
          <dl className="grid grid-cols-3 gap-x-3">
            <div className="flex min-w-0 flex-col">
              <dt className="text-xs text-muted-foreground">{t("shelfLife")}</dt>
              <dd className={cn("break-words text-sm", !hasExpiration && "text-muted-foreground")}>
                {shelfLife}
              </dd>
            </div>
            <div className="flex min-w-0 flex-col">
              <dt className="text-xs text-muted-foreground">{common("status")}</dt>
              <dd>
                {category.isActive ? (
                  <StatusText tone="green">{common("active")}</StatusText>
                ) : (
                  <StatusText>{common("inactive")}</StatusText>
                )}
              </dd>
            </div>
            <div className="flex min-w-0 flex-col">
              <dt className="text-xs text-muted-foreground">{t("lastUpdated")}</dt>
              <dd className="flex flex-col">
                <span className="text-sm tabular-nums">{lastUpdated}</span>
                {category.updatedByName ? (
                  <span className="break-words text-xs text-muted-foreground">
                    {category.updatedByName}
                  </span>
                ) : null}
              </dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  );
}

export function ItemCategoryMobileListSkeleton({ rows }: { rows: number }) {
  return (
    <ul className="border-t" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <li key={index} className="flex flex-col gap-2.5 border-b py-3">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-9 w-full" />
        </li>
      ))}
    </ul>
  );
}
