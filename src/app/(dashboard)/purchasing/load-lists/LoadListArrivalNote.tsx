import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { LoadListArrivalSummary } from "@/lib/load-lists/arrival-summary";

type LoadListArrivalNoteProps = {
  arrival: LoadListArrivalSummary;
  /** Shown for an unscheduled load list, which has no arrival fact to report. */
  unscheduledNote?: string;
  className?: string;
};

/** The arrival fact beside a date: early, late, past ETA, or expected. */
export function LoadListArrivalNote({
  arrival,
  unscheduledNote,
  className,
}: LoadListArrivalNoteProps) {
  const t = useTranslations("loadListsPage");

  if (arrival.kind === "expected" && arrival.pastEtaDays > 0) {
    return (
      <span className={cn("font-semibold text-red-700 dark:text-red-400", className)}>
        {t("pastEtaDays", { count: arrival.pastEtaDays })}
      </span>
    );
  }

  const note =
    arrival.kind === "arrived"
      ? arrival.etaVarianceDays === null
        ? t("noEtaRecorded")
        : arrival.etaVarianceDays === 0
          ? t("arrivedOnEta")
          : arrival.etaVarianceDays < 0
            ? t("arrivedEarly", { count: -arrival.etaVarianceDays })
            : t("arrivedLate", { count: arrival.etaVarianceDays })
      : arrival.kind === "expected"
        ? t("expected")
        : unscheduledNote;

  if (!note) return null;
  return <span className={cn("text-muted-foreground", className)}>{note}</span>;
}
