import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { translations } from "@/lib/i18n/translations";
import type {
  ItemCategoriesPageResponse,
  ItemCategoryExpirationFilter,
} from "@/types/item-category";
import ItemCategoriesPage from "./page";

const state = vi.hoisted(() => ({
  data: undefined as ItemCategoriesPageResponse | undefined,
  canView: true,
  canEdit: true,
  isPending: false,
  isPlaceholderData: false,
  fetchStatus: "idle" as "idle" | "fetching",
  page: 1,
  expirationFilter: "all" as "all" | ItemCategoryExpirationFilter,
  query: vi.fn(),
}));

vi.mock("react", async (load) => {
  const react = await load<typeof import("react")>();
  return {
    ...react,
    useState: (initial: unknown) => {
      if (initial === "all") return [state.expirationFilter, vi.fn()];
      if (initial === 1) {
        return [
          state.page,
          (page: number) => {
            state.page = page;
          },
        ];
      }
      return react.useState(initial);
    },
  };
});
vi.mock("@/hooks/usePermissions", () => ({
  usePermissions: () => ({
    canView: () => state.canView,
    canEdit: () => state.canEdit,
    permissions: {},
    isLoading: false,
    error: null,
  }),
}));
vi.mock("@/hooks/useItemCategories", () => ({
  useItemCategoriesPage: (...args: unknown[]) => {
    state.query(...args);
    return {
      data: state.data,
      isPending: state.isPending,
      isPlaceholderData: state.isPlaceholderData,
      isError: false,
      isSuccess: state.data !== undefined,
      fetchStatus: state.fetchStatus,
    };
  },
}));

const render = (locale: "en" | "zh" = "en") =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={translations[locale]} timeZone="Asia/Manila">
      <ItemCategoriesPage />
    </NextIntlClientProvider>
  );

const category = (
  id: string,
  name: string,
  expirationDuration: number | null,
  expirationUnit: "days" | "months" | "years" | null,
  details: { description?: string; isActive?: boolean; updatedByName?: string } = {}
) => ({
  id,
  code: id.toUpperCase(),
  name,
  description: details.description ?? null,
  isActive: details.isActive ?? true,
  // 23:30 UTC is already the next day in Manila, the page's timezone.
  updatedAt: "2026-11-27T23:30:00Z",
  updatedByName: details.updatedByName ?? null,
  expirationDuration,
  expirationUnit,
});

const firstPageQuery = { page: 1, limit: 10, search: "", expiration: null };

beforeEach(() => {
  state.canView = true;
  state.canEdit = true;
  state.isPending = false;
  state.isPlaceholderData = false;
  state.fetchStatus = "idle";
  state.page = 1;
  state.expirationFilter = "all";
  state.query.mockClear();
  state.data = {
    data: [
      category("molding", "Molding", 1, "years", {
        description: "Frame moldings and profiles",
        updatedByName: "Juan Dela Cruz",
      }),
      category("glass", "Glass", 18, "months"),
      category("trim", "Trim", 6, "months"),
      category("adhesive", "Adhesive", 30, "days"),
      category("backing", "Backing", null, null, { isActive: false }),
    ],
    pagination: { page: 1, limit: 10, total: 22, totalPages: 3 },
    expirationCounts: { set: 15, notSet: 7 },
  };
});

it("renders description, shelf life, status, last update and filter counts in both locales", () => {
  const en = render();
  const zh = render("zh");

  expect(state.query).toHaveBeenCalledWith(firstPageQuery, true);
  expect(en).toContain(">1 year and 6 months</td>");
  expect(en).toContain(">1 year</td>");
  expect(en).toContain(">30 days</td>");
  expect(en).not.toContain("Received Today Expires");
  expect(en).not.toContain("Nov 30, 2027");
  expect(en).toContain(">Not Set</td>");
  expect(en).toContain("MOLDING");
  expect(en).toContain(">Frame moldings and profiles</span>");
  expect(en).toContain(">Active</span>");
  expect(en).toContain(">Inactive</span>");
  expect(en).toContain(">Nov 28, 2026</span>");
  expect(en).toContain(">Juan Dela Cruz</span>");
  expect(en).toContain(">Last Updated</th>");
  expect(en).toContain("All (22)");
  expect(en).toContain("Set (15)");
  expect(en).toContain("Not Set (7)");
  expect(en).toContain("Page 1 of 3");
  expect(en).toContain("Edit Expiration for Molding");
  expect(en).toContain("More Actions for Molding");
  expect(zh).toContain(">1 年 6 个月</td>");
  expect(zh).toContain(">未设置</td>");
  expect(zh).toContain(">非活跃</span>");
  expect(zh).toContain("2026年11月28日");
  expect(zh).toContain("未设置（7）");
});

it("keeps the title, search, filter and table header visible on first load", () => {
  state.data = undefined;
  state.isPending = true;
  const html = render();

  expect(html).toContain("Item Categories");
  expect(html).toContain('aria-label="Search categories"');
  expect(html).toContain('aria-label="Filter by Expiration"');
  expect(html).toContain(">All</button>");
  expect(html).toContain("Shelf Life");
  expect(html).toContain('aria-busy="true"');
  expect(html).not.toContain("No matching item categories.");
});

it("keeps previous rows on screen while a new page or filter loads", () => {
  state.isPlaceholderData = true;
  const html = render();

  expect(html).toContain("Molding");
  expect(html).toContain('aria-busy="true"');
});

it("reloads the last available page after an edit removes the final filtered row", () => {
  state.page = 2;
  state.expirationFilter = "not_set";
  state.data = {
    data: [category("wedges", "Wedges", null, null)],
    pagination: { page: 2, limit: 10, total: 11, totalPages: 2 },
    expirationCounts: { set: 6, notSet: 11 },
  };
  expect(render()).toContain("Page 2 of 2");

  state.data = {
    data: [],
    pagination: { page: 2, limit: 10, total: 10, totalPages: 1 },
    expirationCounts: { set: 7, notSet: 10 },
  };
  state.isPlaceholderData = true;
  expect(render()).not.toContain("Page 2 of 1");
  expect(state.page).toBe(2);

  state.isPlaceholderData = false;
  state.fetchStatus = "fetching";
  render();
  expect(state.page).toBe(2);

  state.fetchStatus = "idle";
  render();
  expect(state.page).toBe(1);

  state.isPlaceholderData = true;
  const loading = render();
  expect(state.query).toHaveBeenLastCalledWith({ ...firstPageQuery, expiration: "not_set" }, true);
  expect(loading).toContain('aria-busy="true"');
  expect(loading).not.toContain("No matching item categories.");

  state.isPlaceholderData = false;
  state.data = {
    ...state.data,
    data: [category("backing", "Backing", null, null)],
    pagination: { ...state.data.pagination, page: 1 },
  };
  const remaining = render();
  expect(remaining).toContain("Page 1 of 1");
  expect(remaining).toContain("Backing");
});

it("returns to page one before showing a filter with zero matching rows", () => {
  state.page = 2;
  state.data = {
    data: [],
    pagination: { page: 2, limit: 10, total: 0, totalPages: 0 },
    expirationCounts: { set: 0, notSet: 0 },
  };
  expect(render()).not.toContain("No matching item categories.");
  expect(state.page).toBe(1);

  state.data = { ...state.data, pagination: { ...state.data.pagination, page: 1 } };
  expect(render()).toContain("No matching item categories.");
});

it("hides edit actions for view-only users and does not load the page for denied users", () => {
  state.canEdit = false;
  const viewOnly = render();
  expect(viewOnly).toContain("Molding");
  expect(viewOnly).not.toContain("Edit Expiration for Molding");
  expect(viewOnly).not.toContain("More Actions for Molding");

  state.canView = false;
  state.canEdit = true;
  const denied = render();
  expect(state.query).toHaveBeenLastCalledWith(firstPageQuery, false);
  expect(denied).not.toContain("Molding");
  expect(denied).toContain("You do not have permission to view item categories.");
});
