"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { summarizeLoadListArrival } from "@/lib/load-lists/arrival-summary";
import type { LoadList } from "@/types/load-list";
import { LoadListArrivalNote } from "./LoadListArrivalNote";
import { LoadListStatusText } from "./LoadListStatusText";
import { formatLoadListContainerSeal, formatLoadListCurrency } from "./load-list-display";

const SKELETON_ROW_COUNT = 8;

type LoadListTableProps = {
  loadLists: LoadList[];
  isLoading: boolean;
  asOfDate?: string;
  canViewTotalAmount: boolean;
  formatDate: (value: string) => string;
  onOpen: (loadList: LoadList) => void;
  renderRowActions: (loadList: LoadList) => ReactNode;
};

export function LoadListTable({
  loadLists,
  isLoading,
  asOfDate,
  canViewTotalAmount,
  formatDate,
  onOpen,
  renderRowActions,
}: LoadListTableProps) {
  const t = useTranslations("loadListsPage");
  const locale = useLocale();

  return (
    <Table containerClassName="overflow-visible">
      <TableHeader className="sticky top-0 z-10 bg-background [&_th]:bg-background">
        <TableRow>
          <TableHead className="whitespace-nowrap">{t("llNumber")}</TableHead>
          <TableHead className="whitespace-nowrap">{t("statusHeading")}</TableHead>
          <TableHead>{t("supplier")}</TableHead>
          <TableHead className="whitespace-nowrap">{t("containerSeal")}</TableHead>
          <TableHead className="whitespace-nowrap">{t("arrival")}</TableHead>
          {canViewTotalAmount && (
            <TableHead className="whitespace-nowrap text-right">{t("totalAmount")}</TableHead>
          )}
          <TableHead>
            <span className="sr-only">{t("actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading
          ? Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
              <TableRow key={index}>
                <TableCell>
                  <Skeleton className="h-4 w-24" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-16" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-40" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-36" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-24" />
                </TableCell>
                {canViewTotalAmount && (
                  <TableCell>
                    <Skeleton className="ml-auto h-4 w-20" />
                  </TableCell>
                )}
                <TableCell>
                  <Skeleton className="ml-auto h-8 w-16" />
                </TableCell>
              </TableRow>
            ))
          : loadLists.map((loadList) => {
              const arrival = asOfDate ? summarizeLoadListArrival(loadList, asOfDate) : null;
              return (
                <TableRow
                  key={loadList.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => onOpen(loadList)}
                >
                  <TableCell className="whitespace-nowrap">
                    <Link
                      href={`/purchasing/load-lists/${loadList.id}`}
                      className="font-semibold hover:underline"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {loadList.llNumber}
                    </Link>
                    {loadList.supplierLlNumber && (
                      <div className="text-xs text-muted-foreground">
                        {t("supplierPrefix", { value: loadList.supplierLlNumber })}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <LoadListStatusText status={loadList.status} />
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{loadList.supplier?.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {t("supplierDestination", {
                        code: loadList.supplier?.code ?? t("noValue"),
                        destination: loadList.destinationBusinessUnit?.name ?? t("noValue"),
                      })}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    <div>{formatLoadListContainerSeal(loadList, t("noContainer"))}</div>
                    {loadList.batchNumber && (
                      <div className="text-xs text-muted-foreground">
                        {t("batchValue", { value: loadList.batchNumber })}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {!arrival || arrival.kind === "unscheduled" ? (
                      <span className="text-muted-foreground">{t("noEta")}</span>
                    ) : (
                      <>
                        <div className="tabular-nums">
                          {arrival.kind === "expected"
                            ? t("etaDate", { date: formatDate(arrival.date) })
                            : formatDate(arrival.date)}
                        </div>
                        <LoadListArrivalNote arrival={arrival} className="block text-xs" />
                      </>
                    )}
                  </TableCell>
                  {canViewTotalAmount && (
                    <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                      {formatLoadListCurrency(
                        loadList.totalAmount ?? 0,
                        loadList.currency ?? "PHP",
                        locale
                      )}
                    </TableCell>
                  )}
                  <TableCell className="text-right" onClick={(event) => event.stopPropagation()}>
                    {renderRowActions(loadList)}
                  </TableCell>
                </TableRow>
              );
            })}
      </TableBody>
    </Table>
  );
}
