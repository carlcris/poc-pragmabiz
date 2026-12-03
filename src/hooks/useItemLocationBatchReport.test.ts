import type { QueryKey } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import {
  type ItemLocationBatchReportResponse,
  useItemLocationBatchReport,
} from "./useItemLocationBatchReport";

type ReportQueryOptions = {
  queryKey: QueryKey;
  queryFn: () => Promise<ItemLocationBatchReportResponse>;
};

const state = vi.hoisted(() => ({
  options: undefined as ReportQueryOptions | undefined,
}));
vi.mock("@tanstack/react-query", () => ({
  useQuery: (options: ReportQueryOptions) => {
    state.options = options;
  },
}));

afterEach(() => {
  state.options = undefined;
  vi.unstubAllGlobals();
});

it("sends all checked item and location IDs and omits cleared filters", async () => {
  const fetch = vi.fn<(url: string) => Promise<Response>>(async () => Response.json({ data: [] }));
  vi.stubGlobal("fetch", fetch);
  const filters = {
    warehouseId: "warehouse",
    groupBy: "location",
    includeEmptyBatches: true,
    locale: "en",
    enabled: false,
  } as const;
  const requestReport = async () => {
    await state.options?.queryFn();
    const url = fetch.mock.lastCall?.[0];
    if (!url) throw new Error("Missing report request");
    return new URL(url, "http://localhost").searchParams;
  };

  const locationIds = ["rack", "bin"];
  const itemIds = ["item-a", "item-b"];
  useItemLocationBatchReport({ ...filters, locationIds, itemIds });
  const withSelectionsKey = state.options?.queryKey;
  const params = await requestReport();
  expect(params.getAll("locationIds")).toEqual(locationIds);
  expect(params.getAll("itemIds")).toEqual(itemIds);
  expect(params.has("itemId")).toBe(false);
  expect(Object.fromEntries(params)).toMatchObject({
    warehouseId: "warehouse",
    groupBy: "location",
    includeEmptyBatches: "true",
    locale: "en",
  });

  useItemLocationBatchReport({ ...filters, locationIds, itemIds: [] });
  const withoutItems = await requestReport();
  expect(withoutItems.has("itemIds")).toBe(false);
  expect(withoutItems.getAll("locationIds")).toEqual(locationIds);
  expect(state.options?.queryKey).not.toEqual(withSelectionsKey);

  useItemLocationBatchReport(filters);
  const withoutSelections = await requestReport();
  expect(withoutSelections.has("locationIds")).toBe(false);
  expect(withoutSelections.has("itemIds")).toBe(false);
});
