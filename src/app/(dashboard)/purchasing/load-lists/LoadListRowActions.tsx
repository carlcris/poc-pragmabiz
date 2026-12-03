"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { CheckCircle2, MoreVertical, Pencil, Trash2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { LoadList } from "@/types/load-list";

type LoadListRowActionsProps = {
  loadList: LoadList;
  canEdit: boolean;
  canDelete: boolean;
  isStatusUpdating: boolean;
  isDeleting: boolean;
  onEdit: (loadList: LoadList) => void;
  onConfirm: (loadList: LoadList) => void;
  onCancel: (loadList: LoadList) => void;
  onDelete: (loadList: LoadList) => void;
};

const CANCEL_BLOCKED_STATUSES = new Set<LoadList["status"]>([
  "cancelled",
  "received",
  "arrived",
  "receiving",
  "pending_approval",
]);

/**
 * Edit and Confirm stay visible from md up; at phone width they move into the
 * kebab with the destructive actions. Rows without a workflow action offer View.
 */
export function LoadListRowActions({
  loadList,
  canEdit,
  canDelete,
  isStatusUpdating,
  isDeleting,
  onEdit,
  onConfirm,
  onCancel,
  onDelete,
}: LoadListRowActionsProps) {
  const t = useTranslations("loadListsPage");
  const isOwnLoadList = loadList.isSourceBusinessUnit;
  const isEditableStatus = loadList.status === "draft" || loadList.status === "confirmed";
  const showEdit = isOwnLoadList && canEdit && isEditableStatus;
  const showConfirm = isOwnLoadList && canEdit && loadList.status === "draft";
  const showCancel = isOwnLoadList && canEdit && !CANCEL_BLOCKED_STATUSES.has(loadList.status);
  const showDelete = isOwnLoadList && canDelete && isEditableStatus;
  const hasDestructiveAction = showCancel || showDelete;

  if (!showEdit && !showConfirm && !hasDestructiveAction) {
    return (
      <Button asChild variant="outline" size="sm" className="h-8 px-3">
        <Link href={`/purchasing/load-lists/${loadList.id}`}>{t("view")}</Link>
      </Button>
    );
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {showEdit && (
        <Button
          variant="outline"
          size="sm"
          className="hidden h-8 px-2 md:inline-flex"
          onClick={() => onEdit(loadList)}
        >
          <Pencil aria-hidden="true" className="mr-2 h-4 w-4" />
          {t("edit")}
        </Button>
      )}
      {showConfirm && (
        <Button
          variant="outline"
          size="sm"
          className="hidden h-8 px-2 md:inline-flex"
          onClick={() => onConfirm(loadList)}
        >
          <CheckCircle2 aria-hidden="true" className="mr-2 h-4 w-4" />
          {t("confirm")}
        </Button>
      )}
      {(hasDestructiveAction || showEdit || showConfirm) && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className={hasDestructiveAction ? "h-8 w-8 p-0" : "h-8 w-8 p-0 md:hidden"}
              aria-label={t("moreActionsFor", { code: loadList.llNumber })}
            >
              <MoreVertical aria-hidden="true" className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {showEdit && (
              <DropdownMenuItem className="md:hidden" onClick={() => onEdit(loadList)}>
                <Pencil aria-hidden="true" className="h-4 w-4" />
                <span>{t("edit")}</span>
              </DropdownMenuItem>
            )}
            {showConfirm && (
              <DropdownMenuItem className="md:hidden" onClick={() => onConfirm(loadList)}>
                <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                <span>{t("confirm")}</span>
              </DropdownMenuItem>
            )}
            {showCancel && (
              <DropdownMenuItem
                onClick={() => onCancel(loadList)}
                disabled={isStatusUpdating}
                className="text-destructive focus:text-destructive"
              >
                <XCircle aria-hidden="true" className="h-4 w-4" />
                <span>{t("cancel")}</span>
              </DropdownMenuItem>
            )}
            {showDelete && (
              <DropdownMenuItem
                onClick={() => onDelete(loadList)}
                disabled={isDeleting}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 aria-hidden="true" className="h-4 w-4" />
                <span>{t("delete")}</span>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
