import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import type { DeliveryNoteWarehouse } from "@/types/delivery-note";
import type { CreatePickListPayload } from "@/types/pick-list";
import type { WarehouseLocationSelect } from "./WarehouseLocationSelect";
import { PickAllocationScope } from "./PickAllocationScope";

type Scopes = NonNullable<CreatePickListPayload["locationScopes"]>;
type SelectorProps = ComponentProps<typeof WarehouseLocationSelect>;

const { selectors } = vi.hoisted(() => ({
  selectors: new Map<SelectorProps["warehouseId"], SelectorProps>(),
}));

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("./WarehouseLocationSelect", () => ({
  WarehouseLocationSelect: (props: SelectorProps) => {
    selectors.set(props.warehouseId, props);
    return (
      <button id={props.triggerId} disabled={props.disabled} aria-describedby={props.describedBy} />
    );
  },
}));

const source = (
  id: string,
  warehouse_code: string,
  warehouse_name: string
): DeliveryNoteWarehouse => ({
  id,
  warehouse_code,
  warehouse_name,
  address_line1: null,
  address_line2: null,
  city: null,
  state: null,
  postal_code: null,
  country: null,
});

const warehouses = [source("first", "WH-BU01", "North"), source("second", "WH-BU02", "South")];

beforeEach(() => selectors.clear());

it("selects and clears a warehouse independently from the other source", () => {
  let selected: Scopes = [];
  const render = () =>
    renderToStaticMarkup(
      <PickAllocationScope
        warehouses={warehouses}
        value={selected}
        onValueChange={(scopes) => {
          selected = scopes;
        }}
      />
    );

  const markup = render();
  const first = selectors.get("first")!;
  const second = selectors.get("second")!;
  expect(markup).toContain("WH-BU01 – North");
  expect(markup).toContain("WH-BU02 – South");
  expect(first.triggerId).not.toBe(second.triggerId);
  expect(markup).toContain(`for="${first.triggerId}"`);
  expect(markup).toContain(`for="${second.triggerId}"`);
  expect(first).toMatchObject({ value: "", allowNone: true });
  expect(second).toMatchObject({ value: "", allowNone: true });

  first.onValueChange("north-rack");
  render();
  selectors.get("second")!.onValueChange("south-rack");
  render();
  expect(selectors.get("first")?.value).toBe("north-rack");
  expect(selectors.get("second")?.value).toBe("south-rack");
  expect(selected).toEqual([
    { warehouseId: "first", locationId: "north-rack" },
    { warehouseId: "second", locationId: "south-rack" },
  ]);

  selectors.get("first")!.onValueChange("");
  render();
  expect(selectors.get("first")?.value).toBe("");
  expect(selectors.get("second")?.value).toBe("south-rack");
  expect(selected).toEqual([{ warehouseId: "second", locationId: "south-rack" }]);
});

it("disables both controls during a save", () => {
  renderToStaticMarkup(
    <PickAllocationScope warehouses={warehouses} value={[]} onValueChange={vi.fn()} disabled />
  );
  expect(selectors.get("first")?.disabled).toBe(true);
  expect(selectors.get("second")?.disabled).toBe(true);
});

it("shows no controls when the document has no source warehouses", () => {
  expect(
    renderToStaticMarkup(<PickAllocationScope warehouses={[]} value={[]} onValueChange={vi.fn()} />)
  ).toBe("");
  expect(selectors.size).toBe(0);
});
