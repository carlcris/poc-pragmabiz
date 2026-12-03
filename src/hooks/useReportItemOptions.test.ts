import {
  InfiniteQueryObserver,
  QueryClient,
  type InfiniteData,
  type InfiniteQueryObserverOptions,
  type QueryKey,
} from "@tanstack/react-query";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { ReportItemOptionsResponse } from "@/types/report-item-options";
import { useReportItemOptions } from "./useReportItemOptions";

type LookupOptions = InfiniteQueryObserverOptions<
  ReportItemOptionsResponse,
  Error,
  InfiniteData<ReportItemOptionsResponse>,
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
    select({ user: { companyId: "company" }, isAuthenticated: true }),
}));

function lookupOptions(filters: Parameters<typeof useReportItemOptions>[0]) {
  function ReportItemLookup() {
    useReportItemOptions(filters);
    return null;
  }
  renderToStaticMarkup(createElement(ReportItemLookup));
  if (!state.options) throw new Error("Missing item lookup options");
  return state.options;
}

it("paginates the existing six-item and new five-item pickers with separate caches", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const catalog = Array.from({ length: 7 }, (_, index) => ({
    id: `item-${index}`,
    code: `MAT-${index}`,
    name: `Mat ${index}`,
  }));
  state.get.mockImplementation(
    async (_path: string, { params }: { params: { page: number; limit: number } }) => {
      const start = (params.page - 1) * params.limit;
      const end = start + params.limit;
      return { data: catalog.slice(start, end), hasMore: end < catalog.length };
    }
  );

  try {
    const filters = { search: "  mat  " };
    const single = new InfiniteQueryObserver(client, lookupOptions(filters));
    await single.refetch();
    expect(single.getCurrentResult().data?.pages[0].data).toEqual(catalog.slice(0, 6));
    expect(single.getCurrentResult().hasNextPage).toBe(true);

    const multi = new InfiniteQueryObserver(client, lookupOptions({ ...filters, pageSize: 5 }));
    expect(multi.getCurrentResult().data).toBeUndefined();
    await multi.refetch();
    expect(multi.getCurrentResult().data?.pages[0].data).toEqual(catalog.slice(0, 5));
    expect(multi.getCurrentResult().hasNextPage).toBe(true);

    const multiResult = await multi.fetchNextPage({ cancelRefetch: false });
    expect(multiResult.data?.pages.flatMap(({ data }) => data)).toEqual(catalog);
    expect(multiResult.hasNextPage).toBe(false);
    expect(single.getCurrentResult().data?.pages).toHaveLength(1);

    const singleResult = await single.fetchNextPage({ cancelRefetch: false });
    expect(singleResult.data?.pages.flatMap(({ data }) => data)).toEqual(catalog);
    expect(singleResult.hasNextPage).toBe(false);
    await multi.fetchNextPage({ cancelRefetch: false });
    await single.fetchNextPage({ cancelRefetch: false });

    expect(state.get.mock.calls).toEqual(
      [
        { page: 1, limit: 6 },
        { page: 1, limit: 5 },
        { page: 2, limit: 5 },
        { page: 2, limit: 6 },
      ].map((params) => [
        "/api/reports/item-options",
        { params: { ...params, search: "mat" }, signal: expect.any(AbortSignal) },
      ])
    );
  } finally {
    client.clear();
  }
});
