import {
  Children,
  isValidElement,
  type ChangeEvent,
  type ComponentProps,
  type InputEvent,
  type ReactNode,
  type SubmitEvent,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { translations } from "@/lib/i18n/translations";
import type { ItemCategoryWithExpiration } from "@/types/item-category";
import { ItemCategoryExpirationSheet } from "./ItemCategoryExpirationSheet";

type FormProps = ComponentProps<"form">;

const state = vi.hoisted(() => ({
  values: [] as unknown[],
  stateIndex: 0,
  form: undefined as FormProps | undefined,
  durationInputs: new Map<string, ComponentProps<"input">>(),
  rule: undefined as string | undefined,
  onRuleChange: undefined as ((rule: string) => void) | undefined,
  sheetOpen: undefined as boolean | undefined,
  onSheetUnmounted: undefined as ((event: Event) => void) | undefined,
  isPending: false,
  onClose: vi.fn(),
  successToast: vi.fn(),
}));

vi.mock("react", async (load) => ({
  ...(await load<typeof import("react")>()),
  useState: (initial: unknown) => {
    const index = state.stateIndex++;
    if (!(index in state.values)) {
      state.values[index] = typeof initial === "function" ? initial() : initial;
    }
    return [
      state.values[index],
      (value: unknown) => {
        state.values[index] = typeof value === "function" ? value(state.values[index]) : value;
      },
    ];
  },
}));
vi.mock("@/hooks/useItemCategories", async () => {
  const { itemCategoriesApi } = await import("@/lib/api/item-categories");
  return {
    useUpdateItemCategoryExpiration: (id: string) => ({
      isPending: state.isPending,
      mutateAsync: itemCategoriesApi.updateExpiration.bind(null, id),
    }),
  };
});
vi.mock("sonner", () => ({ toast: { success: state.successToast } }));
vi.mock("@/components/ui/sheet", () => {
  const passThrough = ({ children }: { children?: ReactNode }) => children;
  return {
    Sheet: ({ children, open }: { children: ReactNode; open: boolean }) => {
      state.sheetOpen = open;
      return children;
    },
    SheetClose: passThrough,
    SheetContent: ({
      children,
      onCloseAutoFocus,
    }: {
      children: ReactNode;
      onCloseAutoFocus: (event: Event) => void;
    }) => {
      state.onSheetUnmounted = onCloseAutoFocus;
      Children.forEach(children, (child) => {
        if (isValidElement<FormProps>(child) && child.type === "form") state.form = child.props;
      });
      return children;
    },
    SheetHeader: passThrough,
    SheetTitle: passThrough,
    SheetDescription: passThrough,
    SheetFooter: passThrough,
  };
});
vi.mock("@/components/ui/radio-group", () => ({
  RadioGroup: ({
    children,
    value,
    onValueChange,
  }: {
    children: ReactNode;
    value: string;
    onValueChange: (value: string) => void;
  }) => {
    state.rule = value;
    state.onRuleChange = onValueChange;
    return children;
  },
  RadioGroupItem: () => null,
}));
vi.mock("@/components/ui/input", () => ({
  Input: (props: ComponentProps<"input">) => {
    if (props.name) state.durationInputs.set(props.name, props);
    return <input {...props} />;
  },
}));

const category: ItemCategoryWithExpiration = {
  id: "category",
  code: "MOLD",
  name: "Molding",
  description: "Frame moldings and profiles",
  isActive: true,
  updatedAt: "2026-11-28T03:15:00Z",
  updatedByName: null,
  expirationDuration: 1,
  expirationUnit: "years",
};

function render(selectedCategory = category) {
  state.stateIndex = 0;
  state.durationInputs.clear();
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="en" messages={translations.en} timeZone="Asia/Manila">
      <ItemCategoryExpirationSheet category={selectedCategory} onClose={state.onClose} />
    </NextIntlClientProvider>
  );
}

function enterDuration(field: "years" | "months" | "days", value: string) {
  const input = state.durationInputs.get(field);
  if (!input) throw new Error(`Missing duration field: ${field}`);
  if (value === "" || value === "-" || value.endsWith(".")) {
    input.onInput?.({ currentTarget: { value } } as InputEvent<HTMLInputElement>);
  } else {
    input.onChange?.({ target: { value } } as ChangeEvent<HTMLInputElement>);
  }
}

async function submit(selectedCategory = category) {
  render(selectedCategory);
  await state.form?.onSubmit?.({ preventDefault() {} } as SubmitEvent<HTMLFormElement>);
}

const patchBody = (
  settings: Pick<ItemCategoryWithExpiration, "expirationDuration" | "expirationUnit">
) => expect.objectContaining({ method: "PATCH", body: JSON.stringify(settings) });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-30T12:00:00Z"));
  state.values = [];
  state.isPending = false;
  state.onClose.mockClear();
  state.successToast.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("names the category and previews today's expiration date as the duration changes", () => {
  const html = render();
  expect(html).toContain("Molding");
  expect(html).toContain("MOLD");
  expect(html).toContain("Frame moldings and profiles");
  expect(html).toContain("<strong");
  expect(html).toContain("Nov 30, 2027</strong>");

  enterDuration("months", "3");
  // 30 Feb does not exist, so the date clamps to the last day of the month.
  expect(render()).toContain("Feb 29, 2028</strong>");

  enterDuration("months", "14");
  const invalid = render();
  expect(invalid).toContain("The expiration preview appears once the duration is valid.");
  expect(invalid).toContain("Enter whole months from 0 to 11.");
  expect(invalid).toContain('aria-invalid="true"');
});

it("keeps the sheet open and translates a missing-category response", async () => {
  const fetch = vi.fn(async () =>
    Response.json(
      { code: "CATEGORY_EXPIRATION_NOT_FOUND", error: "API fallback must not be rendered" },
      { status: 404 }
    )
  );
  vi.stubGlobal("fetch", fetch);
  render();
  enterDuration("years", "2");
  await submit();
  const failed = render();

  expect(fetch).toHaveBeenCalledWith(
    "/api/item-categories/category/expiration",
    patchBody({ expirationDuration: 24, expirationUnit: "months" })
  );
  expect(failed).toContain("This category is no longer available.");
  expect(failed).not.toContain("API fallback must not be rendered");
  expect(state.onClose).not.toHaveBeenCalled();
  expect(state.successToast).not.toHaveBeenCalled();
});

it("blocks duplicate submissions, then saves No Automatic Expiration as a null pair", async () => {
  const fetch = vi.fn(async () =>
    Response.json({ data: { ...category, expirationDuration: null, expirationUnit: null } })
  );
  vi.stubGlobal("fetch", fetch);
  state.isPending = true;
  expect(render()).toContain("Saving…");
  expect(state.durationInputs.get("years")?.disabled).toBe(true);
  await submit();
  expect(fetch).not.toHaveBeenCalled();

  state.isPending = false;
  render();
  state.onRuleChange?.("none");
  const none = render();
  expect(none).toContain("New batches in this category get no expiration date.");
  expect(state.durationInputs.size).toBe(0);
  await submit();
  expect(fetch).toHaveBeenCalledWith(
    "/api/item-categories/category/expiration",
    patchBody({ expirationDuration: null, expirationUnit: null })
  );
  expect(state.successToast).toHaveBeenCalledWith("Expiration duration saved.");
  // Saving starts the slide-out; the parent hears about it once the panel has unmounted.
  render();
  expect(state.sheetOpen).toBe(false);
  expect(state.onClose).not.toHaveBeenCalled();
  const unmountFocus = new Event("focusScope.autoFocusOnUnmount", { cancelable: true });
  state.onSheetUnmounted?.(unmountFocus);
  expect(state.onClose).toHaveBeenCalledTimes(1);
  // The page returns focus to the row's Edit button, so Radix must not move it afterwards.
  expect(unmountFocus.defaultPrevented).toBe(true);
});

it.each([
  { years: "1", months: "6", amount: 18 },
  { years: "100", months: "0", amount: 1200 },
  { years: "0", months: "11", amount: 11 },
  { years: "", months: "6", amount: 6 },
  { years: "1", months: "", amount: 12 },
])(
  "saves $years years and $months months as one calendar duration",
  async ({ years, months, amount }) => {
    const fetch = vi.fn(async () => Response.json({ data: category }));
    vi.stubGlobal("fetch", fetch);
    render();
    enterDuration("years", years);
    enterDuration("months", months);
    await submit();
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      "/api/item-categories/category/expiration",
      patchBody({ expirationDuration: amount, expirationUnit: "months" })
    );
  }
);

it.each([
  { years: "101", months: "0", message: "Enter whole years from 0 to 100." },
  { years: "1.5", months: "0", message: "Enter whole years from 0 to 100." },
  { years: "-1", months: "6", message: "Enter whole years from 0 to 100." },
  { years: "0", months: "12", message: "Enter whole months from 0 to 11." },
  { years: "1", months: "1e2", message: "Enter whole months from 0 to 11." },
  { years: "100", months: "1", message: "Choose a total between 1 month and 100 years." },
  { years: "0", months: "0", message: "Choose a total between 1 month and 100 years." },
  { years: "", months: "", message: "Choose a total between 1 month and 100 years." },
])(
  "rejects $years years and $months months beside the field",
  async ({ years, months, message }) => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    render();
    enterDuration("years", years);
    enterDuration("months", months);
    await submit();
    expect(render()).toContain(message);
    expect(fetch).not.toHaveBeenCalled();
    expect(state.onClose).not.toHaveBeenCalled();
  }
);

it.each([
  { amount: 18, unit: "months", rule: "calendar", years: "1", months: "6", days: undefined },
  { amount: 2, unit: "years", rule: "calendar", years: "2", months: "0", days: undefined },
  { amount: 45, unit: "days", rule: "days", years: undefined, months: undefined, days: "45" },
  { amount: null, unit: null, rule: "none", years: undefined, months: undefined, days: undefined },
] as const)(
  "restores $amount $unit with its matching rule",
  ({ amount, unit, rule, years, months, days }) => {
    render({ ...category, expirationDuration: amount, expirationUnit: unit });
    expect(state.rule).toBe(rule);
    expect(state.durationInputs.get("years")?.value).toBe(years);
    expect(state.durationInputs.get("months")?.value).toBe(months);
    expect(state.durationInputs.get("days")?.value).toBe(days);
  }
);

it("switches to Days, validates the day count and clears the error on correction", async () => {
  const fetch = vi.fn(async () => Response.json({ data: category }));
  vi.stubGlobal("fetch", fetch);
  render();
  state.onRuleChange?.("days");
  render();
  enterDuration("days", "36501");
  await submit();
  expect(render()).toContain("Enter a whole number from 1 to 36,500 days.");
  expect(fetch).not.toHaveBeenCalled();

  enterDuration("days", "90");
  const corrected = render();
  expect(corrected).not.toContain("Enter a whole number from 1 to 36,500 days.");
  expect(corrected).toContain("Feb 28, 2027</strong>");
  await submit();
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    "/api/item-categories/category/expiration",
    patchBody({ expirationDuration: 90, expirationUnit: "days" })
  );
});
