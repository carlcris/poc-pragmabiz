import {
  InfiniteQueryObserver,
  QueryClient,
  type InfiniteData,
  type InfiniteQueryObserverOptions,
  type QueryKey,
} from "@tanstack/react-query";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import type { ReportLocationOptionsResponse } from "@/types/report-location-options";
import { useReportLocationOptions } from "./useReportLocationOptions";

type LookupOptions = InfiniteQueryObserverOptions<
  ReportLocationOptionsResponse,
  Error,
  InfiniteData<ReportLocationOptionsResponse>,
  QueryKey,
  number
>;

const state = vi.hoisted(() => ({
  options: undefined as LookupOptions | undefined,
  get: vi.fn(),
}));
vi.mock("@tanstack/react-query", async (load) => ({
  ...(await load<typeof import("@tanstack/react-query")>()),
  useInfiniteQuery: (options: LookupOptions) => {
    state.options = options;
  },
}));
vi.mock("@/lib/api", () => ({ apiClient: { get: state.get } }));
vi.mock("@/stores/authStore", () => ({
  useAuthStore: (select: (auth: unknown) => unknown) =>
    select({ user: { id: "user", companyId: "company" }, isAuthenticated: true }),
}));
vi.mock("@/stores/businessUnitStore", () => ({
  useBusinessUnitStore: (select: (businessUnit: unknown) => unknown) =>
    select({ currentBusinessUnit: { id: "unit" }, isLoading: false, isSwitching: false }),
}));

function lookupOptions(filters: Parameters<typeof useReportLocationOptions>[0]) {
  function ReportLocationLookup() {
    useReportLocationOptions(filters);
    return null;
  }
  renderToStaticMarkup(createElement(ReportLocationLookup));
  if (!state.options) throw new Error("Missing location lookup options");
  return state.options;
}

const page = (id: string, hasMore: boolean): ReportLocationOptionsResponse => ({
  data: [
    {
      id,
      warehouseId: "warehouse",
      warehouseName: "Depot",
      code: id,
      name: id,
      locationNamePath: id,
    },
  ],
  hasMore,
});

afterEach(() => {
  state.options = undefined;
  state.get.mockReset();
});

it("appends five-result pages on request and starts at page one for a new search or warehouse", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const filters = { search: "", enabled: true };
  state.get
    .mockResolvedValueOnce(page("rack", true))
    .mockResolvedValueOnce(page("bin", false))
    .mockResolvedValueOnce(page("bin", false))
    .mockResolvedValueOnce(page("rack", false));

  try {
    const initial = new InfiniteQueryObserver(client, lookupOptions(filters));
    await initial.refetch();
    expect(initial.getCurrentResult().hasNextPage).toBe(true);
    expect(state.get).toHaveBeenCalledTimes(1);
    const expanded = await initial.fetchNextPage({ cancelRefetch: false });
    expect(expanded.data?.pages).toEqual([page("rack", true), page("bin", false)]);
    expect(expanded.hasNextPage).toBe(false);
    await initial.fetchNextPage({ cancelRefetch: false });
    expect(state.get).toHaveBeenCalledTimes(2);

    const search = new InfiniteQueryObserver(client, lookupOptions({ ...filters, search: "bin" }));
    const scoped = new InfiniteQueryObserver(
      client,
      lookupOptions({ ...filters, warehouseId: "warehouse" })
    );
    expect(search.getCurrentResult().data).toBeUndefined();
    expect(scoped.getCurrentResult().data).toBeUndefined();
    await search.refetch();
    await scoped.refetch();

    expect(state.get.mock.calls).toEqual(
      [
        { warehouseId: undefined, search: undefined, page: 1 },
        { warehouseId: undefined, search: undefined, page: 2 },
        { warehouseId: undefined, search: "bin", page: 1 },
        { warehouseId: "warehouse", search: undefined, page: 1 },
      ].map((params) => [
        "/api/reports/location-options",
        { params: { ...params, limit: 5 }, signal: expect.any(AbortSignal) },
      ])
    );
  } finally {
    client.clear();
  }
});

it("keeps the loaded options when a later page fails and retries that page", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const first = page("rack", true);
  const last = page("bin", false);
  state.get
    .mockResolvedValueOnce(first)
    .mockRejectedValueOnce(new Error("Location options unavailable"))
    .mockResolvedValueOnce(last);

  try {
    const observer = new InfiniteQueryObserver(
      client,
      lookupOptions({ warehouseId: "warehouse", search: "rack", enabled: true })
    );
    await observer.refetch();
    const failed = await observer.fetchNextPage({ cancelRefetch: false });
    expect(failed.isFetchNextPageError).toBe(true);
    expect(failed.data?.pages).toEqual([first]);

    const recovered = await observer.fetchNextPage({ cancelRefetch: false });
    expect(recovered.data?.pages).toEqual([first, last]);
    expect(recovered.hasNextPage).toBe(false);
    expect(state.get.mock.calls.map(([, options]) => options.params.page)).toEqual([1, 2, 2]);
  } finally {
    client.clear();
  }
});
