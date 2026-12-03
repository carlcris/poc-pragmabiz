import { describe, expect, it } from "vitest";
import { daysBetweenCalendarDates, summarizeLoadListArrival } from "./arrival-summary";

const AS_OF_DATE = "2026-12-02";

describe("summarizeLoadListArrival", () => {
  it("reports arrival against the ETA", () => {
    expect(
      summarizeLoadListArrival(
        { status: "received", estimatedArrivalDate: "2026-11-26", actualArrivalDate: "2026-11-25" },
        AS_OF_DATE
      )
    ).toEqual({ kind: "arrived", date: "2026-11-25", etaVarianceDays: -1 });

    expect(
      summarizeLoadListArrival(
        { status: "receiving", estimatedArrivalDate: null, actualArrivalDate: "2026-12-01" },
        AS_OF_DATE
      )
    ).toEqual({ kind: "arrived", date: "2026-12-01", etaVarianceDays: null });
  });

  it("counts days past ETA only for in-transit load lists", () => {
    expect(
      summarizeLoadListArrival(
        { status: "in_transit", estimatedArrivalDate: "2026-11-25", actualArrivalDate: null },
        AS_OF_DATE
      )
    ).toEqual({ kind: "expected", date: "2026-11-25", pastEtaDays: 7 });

    expect(
      summarizeLoadListArrival(
        { status: "confirmed", estimatedArrivalDate: "2026-11-25", actualArrivalDate: null },
        AS_OF_DATE
      )
    ).toEqual({ kind: "expected", date: "2026-11-25", pastEtaDays: 0 });
  });

  it("marks load lists without dates as unscheduled", () => {
    expect(summarizeLoadListArrival({ status: "draft" }, AS_OF_DATE)).toEqual({
      kind: "unscheduled",
    });
  });
});

describe("daysBetweenCalendarDates", () => {
  it("counts calendar days across month boundaries", () => {
    expect(daysBetweenCalendarDates("2026-11-30", "2026-12-01")).toBe(1);
    expect(daysBetweenCalendarDates("2026-12-01", "2026-11-30")).toBe(-1);
  });
});
