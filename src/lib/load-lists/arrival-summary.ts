import type { LoadListStatus } from "@/types/load-list";
import { isLoadListPastEta } from "./schedule-groups";

export type LoadListArrivalSummary =
  | {
      kind: "arrived";
      date: string;
      /** Days after (positive) or before (negative) the ETA; null without an ETA. */
      etaVarianceDays: number | null;
    }
  | {
      kind: "expected";
      date: string;
      /** Whole days an in-transit load list is past its ETA; 0 when it is not late. */
      pastEtaDays: number;
    }
  | { kind: "unscheduled" };

const DAY_MS = 24 * 60 * 60 * 1000;

// Arrival columns are calendar dates (YYYY-MM-DD); comparing them at UTC midnight
// keeps the day count independent of the viewer's time zone.
const calendarDayNumber = (value: string) => {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return Date.UTC(year, month - 1, day) / DAY_MS;
};

export const daysBetweenCalendarDates = (from: string, to: string) =>
  calendarDayNumber(to) - calendarDayNumber(from);

export const summarizeLoadListArrival = (
  loadList: {
    status: LoadListStatus;
    estimatedArrivalDate?: string | null;
    actualArrivalDate?: string | null;
  },
  asOfDate: string
): LoadListArrivalSummary => {
  const { estimatedArrivalDate, actualArrivalDate } = loadList;

  if (actualArrivalDate) {
    return {
      kind: "arrived",
      date: actualArrivalDate,
      etaVarianceDays: estimatedArrivalDate
        ? daysBetweenCalendarDates(estimatedArrivalDate, actualArrivalDate)
        : null,
    };
  }

  if (estimatedArrivalDate) {
    return {
      kind: "expected",
      date: estimatedArrivalDate,
      pastEtaDays: isLoadListPastEta(loadList, asOfDate)
        ? daysBetweenCalendarDates(estimatedArrivalDate, asOfDate)
        : 0,
    };
  }

  return { kind: "unscheduled" };
};
