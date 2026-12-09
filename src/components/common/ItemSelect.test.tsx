import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { ItemSelect } from "./ItemSelect";

const mocks = vi.hoisted(() => ({
  useItems: vi.fn(),
  active: { id: "active", code: "A", name: "Active product", isActive: true },
  inactive: { id: "inactive", code: "I", name: "Inactive product", isActive: false },
}));

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/hooks/useItems", () => ({
  useItems: mocks.useItems,
  useItem: (id: string) => ({ data: id === mocks.inactive.id ? { data: mocks.inactive } : null }),
}));
vi.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: { children: ReactNode }) => children,
  PopoverTrigger: ({ children }: { children: ReactNode }) => children,
  PopoverContent: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/ui/command", () => ({
  Command: ({ children }: { children: ReactNode }) => children,
  CommandInput: () => null,
  CommandEmpty: () => null,
  CommandList: ({ children }: { children: ReactNode }) => children,
  CommandGroup: ({ children }: { children: ReactNode }) => children,
  CommandItem: ({ value, children }: { value: string; children: ReactNode }) => (
    <div role="option" data-value={value} aria-selected="false">
      {children}
    </div>
  ),
}));

beforeEach(() => {
  mocks.useItems.mockClear();
  mocks.useItems.mockImplementation(({ isActive }: { isActive?: boolean }) => ({
    data: { data: isActive ? [mocks.active] : [mocks.active, mocks.inactive] },
  }));
});

it.each([true, false])(
  "keeps the inactive label out of the results (saved option: %s)",
  (hasSavedOption) => {
    const savedOption = {
      id: "inactive",
      code: "I",
      name: "Inactive product",
      uom: "PCS",
      uomId: "pcs",
      listPrice: 0,
    };
    const html = renderToStaticMarkup(
      <ItemSelect
        value="inactive"
        selectedOption={hasSavedOption ? savedOption : null}
        includeStock
      />
    );

    expect(mocks.useItems).toHaveBeenCalledWith(
      expect.objectContaining({ isActive: true, limit: 5, includeStock: true })
    );
    expect(html).toContain("I - Inactive product");
    expect(html).toContain('role="option" data-value="active"');
    expect(html).not.toContain('role="option" data-value="inactive"');
  }
);

it("offers inactive items as choices for stock history", () => {
  const html = renderToStaticMarkup(<ItemSelect includeInactive />);

  expect(mocks.useItems).toHaveBeenCalledWith(
    expect.objectContaining({ isActive: undefined, limit: 5 })
  );
  expect(html).toContain('role="option" data-value="active"');
  expect(html).toContain('role="option" data-value="inactive"');
});
