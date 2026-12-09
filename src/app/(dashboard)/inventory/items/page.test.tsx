import { beforeEach, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import type { ItemInventoryRow } from "@/types/item-inventory";
import ItemsPage from "./page";
const mocks = vi.hoisted(() => ({
  fetching: false,
  allowed: true,
  canEdit: false,
  isTableLayout: false as boolean | undefined,
  itemStatus: "normal" as ItemInventoryRow["status"],
  effects: [] as Array<() => void | (() => void)>,
  inventoryPreviewUnit: null as { displayLabel: string; qtyPerUnit: number } | null,
  quantities: { onHand: 8, allocated: 2, putawayQty: 1, inTransitCompanyQty: 0, available: 6 },
}));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useEffect: (effect: () => void | (() => void)) => {
    mocks.effects.push(effect);
  },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/hooks/useMediaQuery", () => ({ useMediaQuery: () => mocks.isTableLayout }));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: { quantity?: string }) =>
    values?.quantity ? `${key} ${values.quantity}` : key,
  useLocale: () => "en-US",
}));
vi.mock("@/hooks/useCurrency", () => ({
  useCurrency: () => ({ formatCurrency: (value: number) => `PHP ${value}` }),
}));
vi.mock("@/stores/authStore", () => ({
  useAuthStore: (select: (state: { user: { companyId: string } }) => unknown) =>
    select({ user: { companyId: "company" } }),
}));
vi.mock("@/stores/businessUnitStore", () => ({
  useBusinessUnitStore: (select: (state: unknown) => unknown) =>
    select({ currentBusinessUnit: { id: "unit" }, hasHydrated: true, isLoading: false }),
}));
vi.mock("@/hooks/useInventoryItems", () => ({
  useInventoryItems: () => ({
    data: {
      data: [
        {
          id: "item",
          code: "ITEM123",
          baseUnitCode: "PCS",
          name: "Existing inventory row",
          category: "Category",
          ...mocks.quantities,
          inventoryPreviewUnit: mocks.inventoryPreviewUnit,
          reorderPoint: 3,
          status: mocks.itemStatus,
        },
      ],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    },
    isLoading: false,
    isFetching: mocks.fetching,
  }),
}));
vi.mock("@/hooks/useItems", () => ({
  useSetItemActivation: () => ({ isPending: false }),
  useItemsStats: () => ({
    data: {
      statistics: {
        totalAvailableValue: mocks.allowed ? 123 : null,
        lowStockCount: 0,
        outOfStockCount: 0,
        totalCount: 1,
      },
      capabilities: { canViewTotalAvailableValue: mocks.allowed },
    },
    isLoading: false,
  }),
}));
vi.mock("@/components/permissions/ProtectedRoute", () => ({
  ProtectedRoute: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/permissions/PermissionGuard", () => ({
  EditGuard: ({ children }: { children: ReactNode }) => (mocks.canEdit ? children : null),
}));
vi.mock("@/components/warehouses/WarehouseSelect", () => ({ WarehouseSelect: () => null }));
vi.mock("@/components/items/ItemCategorySelect", () => ({ ItemCategorySelect: () => null }));
vi.mock("@/components/items/ItemImage", () => ({ ItemImage: () => null }));

const PCS_UNIT = '<span class="text-xs font-semibold leading-none tracking-wide">PCS</span></span>';
beforeEach(() => {
  mocks.effects = [];
  mocks.fetching = false;
  mocks.allowed = true;
  mocks.canEdit = false;
  mocks.isTableLayout = false;
  mocks.itemStatus = "normal";
  mocks.inventoryPreviewUnit = null;
  mocks.quantities = {
    onHand: 8,
    allocated: 2,
    putawayQty: 1,
    inTransitCompanyQty: 0,
    available: 6,
  };
});
it("keeps existing rows visible during background refresh", () => {
  mocks.fetching = true;
  const html = renderToStaticMarkup(<ItemsPage />);
  expect(html).toContain("Existing inventory row");
  expect(html).toContain("refreshing");
  expect(html).not.toContain("animate-pulse");
});
it.each([true, false])("uses the statistics response capability: %s", (allowed) => {
  mocks.allowed = allowed;
  const html = renderToStaticMarkup(<ItemsPage />);
  expect(html.includes("totalAvailableValue")).toBe(allowed);
  expect(html.includes("PHP 123")).toBe(allowed);
});

it("does not schedule an initial search reset that can undo quick pagination", () => {
  const setTimeout = vi.fn();
  vi.stubGlobal("window", { setTimeout });
  try {
    renderToStaticMarkup(<ItemsPage />);
    mocks.effects[0]();
    expect(setTimeout).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("renders stacked rows and a collapsed Filters panel on phones", () => {
  const html = renderToStaticMarkup(<ItemsPage />);
  expect(html).not.toContain("<table");
  expect(html).toContain('href="/inventory/items/item"');
  expect(html).toContain("putawayQty");
  expect(html).toContain('aria-controls="inventory-item-filters"');
  expect(html).toMatch(/id="inventory-item-filters" hidden=""/);
});

it("keeps the table and inline filters from md up", () => {
  mocks.isTableLayout = true;
  const html = renderToStaticMarkup(<ItemsPage />);
  expect(html).toContain("<table");
  expect(html).not.toContain('id="inventory-item-filters"');
  expect(html).toContain("md:min-h-96");
});

it.each([true, false])(
  "offers actions for inactive rows only to editors (table layout: %s)",
  (isTableLayout) => {
    mocks.isTableLayout = isTableLayout;
    mocks.itemStatus = "discontinued";

    const readOnly = renderToStaticMarkup(<ItemsPage />);
    expect(readOnly).toContain("Existing inventory row");
    expect(readOnly).toContain(">inactive</span>");
    expect(readOnly).not.toContain('aria-label="moreActions"');

    mocks.canEdit = true;
    const editable = renderToStaticMarkup(<ItemsPage />);
    expect(editable).toContain('aria-label="moreActions"');
  }
);

it.each([true, false])(
  "exposes both stock quantities as dialog buttons (table layout: %s)",
  (isTableLayout) => {
    mocks.isTableLayout = isTableLayout;
    const html = renderToStaticMarkup(<ItemsPage />);
    expect(html).toMatch(
      /<button[^>]*aria-haspopup="dialog"[^>]*aria-label="openOnHand 8 PCS"[^>]*><span[^>]*><span class="underline underline-offset-4">8<\/span><span class="text-xs font-semibold leading-none tracking-wide">PCS<\/span><\/span>/
    );
    expect(html).toMatch(
      /<button[^>]*aria-haspopup="dialog"[^>]*aria-label="openAvailable 6 PCS"[^>]*><span[^>]*><span class="underline underline-offset-4">6<\/span><span[^>]*>PCS<\/span><\/span>/
    );
    expect(html).not.toContain("On Hand Breakdown");
  }
);

it.each([true, false])(
  "shows the nominated unit equivalent below base quantities without parentheses (table layout: %s)",
  (isTableLayout) => {
    mocks.isTableLayout = isTableLayout;
    mocks.inventoryPreviewUnit = { displayLabel: "BOX (50)", qtyPerUnit: 50 };
    mocks.quantities = {
      onHand: 1000,
      allocated: 200,
      putawayQty: 350,
      inTransitCompanyQty: 250.5,
      available: 800,
    };
    const html = renderToStaticMarkup(<ItemsPage />);
    const onHandPreview = html.match(
      /<(?:td|dd)[^>]*><button[^>]*><span class="([^"]+)"><span[^>]*>1,000<\/span><span[^>]*>PCS<\/span><\/span><span class="([^"]+)">20 BOX \(50\)<\/span>/
    );
    // The base figure and its unit share one line; the equivalent sits on its own line below.
    expect(onHandPreview?.[1].split(" ")).toEqual(
      expect.arrayContaining(["inline-flex", "items-center", "whitespace-nowrap"])
    );
    expect(onHandPreview?.[2].split(" ")).toEqual(
      expect.arrayContaining(["block", "md:whitespace-nowrap"])
    );
    expect(html).toContain("4 BOX (50)");
    expect(html).toContain("7 BOX (50)");
    expect(html).toMatch(
      /<button[^>]*aria-haspopup="dialog"[^>]*aria-label="openInTransit 250\.5 PCS"[^>]*><span[^>]*><span class="underline underline-offset-4">250\.5<\/span><span[^>]*>PCS<\/span><\/span>/
    );
    expect(html).toContain("5 BOX (50)");
    expect(html).toContain("16 BOX (50)");
    // The wrapping parentheses are gone; the saved label keeps its own pack size.
    expect(html).not.toContain("(20 BOX (50))");
    expect(html).toContain(`>200</span>${PCS_UNIT}`);
    expect(html).toContain(`>350</span>${PCS_UNIT}`);
    expect(html).toContain(`>800</span>${PCS_UNIT}`);
    expect(html.match(/BOX \(50\)/g)).toHaveLength(5);
  }
);

it.each([true, false])(
  "shows zero company transit as a plain quantity (table layout: %s)",
  (isTableLayout) => {
    mocks.isTableLayout = isTableLayout;
    const html = renderToStaticMarkup(<ItemsPage />);
    expect(html).toContain("inTransitCompany");
    expect(html).toMatch(
      /<(?:td|dd)[^>]*><span[^>]*><span>0<\/span><span[^>]*>PCS<\/span><\/span><\/(?:td|dd)>/
    );
    expect(html).not.toContain('aria-label="openInTransit');
  }
);

it.each([true, false])(
  "shows only the base quantity for zero stock values (table layout: %s)",
  (isTableLayout) => {
    mocks.isTableLayout = isTableLayout;
    mocks.inventoryPreviewUnit = { displayLabel: "BOX (50)", qtyPerUnit: 50 };
    mocks.quantities = {
      ...mocks.quantities,
      onHand: 0,
      allocated: 0,
      putawayQty: 0,
      available: 0,
    };
    const html = renderToStaticMarkup(<ItemsPage />);
    const stockValues = isTableLayout
      ? html.match(/<tbody[^>]*>(.*?)<\/tbody>/)?.[1]
      : html.match(/<dl[^>]*>(.*?)<\/dl>/)?.[1];
    expect(stockValues?.match(/>0<\/span><span[^>]*>PCS</g)).toHaveLength(5);
    expect(html).not.toContain("BOX (50)");
  }
);

it.each([true, false])(
  "shows only whole preview units and drops the fraction (table layout: %s)",
  (isTableLayout) => {
    mocks.isTableLayout = isTableLayout;
    mocks.inventoryPreviewUnit = { displayLabel: "BOX (50)", qtyPerUnit: 50 };
    // 3478 / 50 = 69.56 must read as 69 BOX (50), never 70 and never a fraction.
    mocks.quantities = {
      ...mocks.quantities,
      onHand: 3478,
      allocated: 3478,
      putawayQty: 3478,
      available: 3478,
    };
    const html = renderToStaticMarkup(<ItemsPage />);
    expect(html).toContain("69 BOX (50)");
    expect(html).not.toContain("69.56");
    expect(html).not.toContain("70 BOX (50)");
  }
);

it.each([true, false])(
  "shows zero whole units when stock is under one nominated unit (table layout: %s)",
  (isTableLayout) => {
    mocks.isTableLayout = isTableLayout;
    mocks.inventoryPreviewUnit = { displayLabel: "BOX (50)", qtyPerUnit: 50 };
    mocks.quantities = {
      ...mocks.quantities,
      onHand: 49,
      allocated: 0.5,
      putawayQty: 49,
      available: 49,
    };
    const html = renderToStaticMarkup(<ItemsPage />);
    expect(html.match(/0 BOX \(50\)/g)).toHaveLength(4);
    expect(html).not.toContain("0.98");
    expect(html).not.toContain("0.01");
    expect(html).not.toMatch(/>0\.5</);
  }
);

it.each([true, false])(
  "renders a label saved without a space before its pack size verbatim (table layout: %s)",
  (isTableLayout) => {
    mocks.isTableLayout = isTableLayout;
    mocks.inventoryPreviewUnit = { displayLabel: "BOX(144)", qtyPerUnit: 144 };
    mocks.quantities = {
      ...mocks.quantities,
      onHand: 800,
      allocated: 800,
      putawayQty: 800,
      available: 800,
    };
    const html = renderToStaticMarkup(<ItemsPage />);
    expect(html).toContain("5 BOX(144)");
    expect(html).not.toContain("(5 BOX(144))");
    expect(html).not.toContain("5.55");
  }
);

it.each([true, false])(
  "keeps whole-number base quantities when no unit is nominated (table layout: %s)",
  (isTableLayout) => {
    mocks.isTableLayout = isTableLayout;
    mocks.quantities = {
      ...mocks.quantities,
      onHand: 1000.75,
      allocated: 200,
      putawayQty: 350,
      available: 800,
    };
    const html = renderToStaticMarkup(<ItemsPage />);
    expect(html).toContain(`>1,000</span>${PCS_UNIT}`);
    expect(html).not.toContain("1000.75");
    expect(html).not.toContain("1,000.75");
    expect(html).not.toContain("1,001");
    expect(html).not.toContain("BOX");
  }
);

it("renders breakpoint-switched skeletons before the viewport is known", () => {
  mocks.isTableLayout = undefined;
  const html = renderToStaticMarkup(<ItemsPage />);
  expect(html).not.toContain("Existing inventory row");
  expect(html).not.toContain('id="inventory-item-filters"');
  expect(html).toContain('class="md:hidden"');
  expect(html).toContain("max-md:hidden");
  expect(html).toContain("<table");
});
