import { describe, expect, it } from "vitest";
import {
  LOAD_LIST_SCHEDULE_GROUP_MAX_LIMIT,
  LOAD_LIST_SCHEDULE_GROUP_PAGE_SIZE,
  isLoadListPastEta,
  parseLoadListScheduleGroupLimits,
} from "./schedule-groups";

describe("parseLoadListScheduleGroupLimits", () => {
  it("defaults every group to one page", () => {
    expect(parseLoadListScheduleGroupLimits(new URLSearchParams())).toEqual({
      past_eta: LOAD_LIST_SCHEDULE_GROUP_PAGE_SIZE,
      unscheduled: LOAD_LIST_SCHEDULE_GROUP_PAGE_SIZE,
      upcoming: LOAD_LIST_SCHEDULE_GROUP_PAGE_SIZE,
      arrived: LOAD_LIST_SCHEDULE_GROUP_PAGE_SIZE,
    });
  });

  it("reads each group's limit and bounds invalid or oversized values", () => {
    const limits = parseLoadListScheduleGroupLimits(
      new URLSearchParams("pastEtaLimit=20&unscheduledLimit=0&upcomingLimit=abc&arrivedLimit=5000")
    );

    expect(limits).toEqual({
      past_eta: 20,
      unscheduled: LOAD_LIST_SCHEDULE_GROUP_PAGE_SIZE,
      upcoming: LOAD_LIST_SCHEDULE_GROUP_PAGE_SIZE,
      arrived: LOAD_LIST_SCHEDULE_GROUP_MAX_LIMIT,
    });
  });
});

describe("isLoadListPastEta", () => {
  it("flags only in-transit load lists with an ETA before the business date", () => {
    const asOfDate = "2026-12-02";

    expect(
      isLoadListPastEta({ status: "in_transit", estimatedArrivalDate: "2026-11-25" }, asOfDate)
    ).toBe(true);
    expect(
      isLoadListPastEta({ status: "in_transit", estimatedArrivalDate: "2026-12-02" }, asOfDate)
    ).toBe(false);
    expect(isLoadListPastEta({ status: "in_transit", estimatedArrivalDate: null }, asOfDate)).toBe(
      false
    );
    expect(
      isLoadListPastEta({ status: "confirmed", estimatedArrivalDate: "2026-11-25" }, asOfDate)
    ).toBe(false);
  });
});
