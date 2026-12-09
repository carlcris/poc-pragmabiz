import { afterEach, expect, it, vi } from "vitest";
import type { UseQueryOptions } from "@tanstack/react-query";
import { useItems } from "./useItems";
import { useItemsStock } from "./useItemsStock";

vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQuery: (options: unknown) => options,
}));
vi.mock("@/hooks/useRealtimeDomainInvalidation", () => ({
  useRealtimeDomainInvalidation: vi.fn(),
}));

afterEach(() => vi.unstubAllGlobals());

it.each([
  (isActive?: boolean) => useItems({ includeStock: true, isActive, limit: 5, search: "TEST" }),
  (isActive?: boolean) => useItemsStock({ isActive, limit: 5, search: "TEST" }),
])(
  "sends active filtering and the result limit together on stock-aware catalog requests",
  async (getCatalogOptions) => {
    const fetch = vi.fn().mockImplementation(async () => Response.json({ data: [] }));
    vi.stubGlobal("fetch", fetch);

    for (const isActive of [true, false, undefined]) {
      const { queryFn } = getCatalogOptions(isActive) as unknown as UseQueryOptions;
      await (queryFn as () => Promise<unknown>)();
      const [url] = fetch.mock.lastCall ?? [];
      const params = new URL(String(url), "http://localhost").searchParams;
      expect(params.get("isActive")).toBe(isActive === undefined ? null : String(isActive));
      expect(params.get("limit")).toBe("5");
      expect(params.get("search")).toBe("TEST");
    }
  }
);
