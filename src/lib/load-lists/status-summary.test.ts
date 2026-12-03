import { describe, expect, it } from "vitest";
import { emptyLoadListStatusSummary, mapLoadListStatusSummary } from "./status-summary";

describe("mapLoadListStatusSummary", () => {
  it("returns zero counts for every status when no rows match", () => {
    expect(mapLoadListStatusSummary([], "2026-12-02")).toEqual(
      emptyLoadListStatusSummary("2026-12-02")
    );
    expect(Object.values(emptyLoadListStatusSummary("2026-12-02").counts)).toHaveLength(8);
  });

  it("maps grouped rows into per-status counts, total, and late count", () => {
    const summary = mapLoadListStatusSummary(
      [
        { load_list_status: "draft", load_list_count: 2, late_load_list_count: 0 },
        { load_list_status: "in_transit", load_list_count: "4", late_load_list_count: "1" },
        { load_list_status: "received", load_list_count: 3, late_load_list_count: null },
      ],
      "2026-12-02"
    );

    expect(summary.counts.draft).toBe(2);
    expect(summary.counts.in_transit).toBe(4);
    expect(summary.counts.received).toBe(3);
    expect(summary.counts.cancelled).toBe(0);
    expect(summary.total).toBe(9);
    expect(summary.lateCount).toBe(1);
    expect(summary.asOfDate).toBe("2026-12-02");
  });

  it("ignores statuses outside the load list workflow", () => {
    const summary = mapLoadListStatusSummary(
      [{ load_list_status: "unknown", load_list_count: 5, late_load_list_count: 5 }],
      "2026-12-02"
    );

    expect(summary.total).toBe(0);
    expect(summary.lateCount).toBe(0);
  });
});
