import { QueryClient, QueryObserver, type MutationOptions } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { useCreateVanSale } from "./useCreateVanSale";
import * as keys from "./queryKeys";
import type { CreateVanSaleRequest, VanSaleResponse } from "@/types/van-sale";

const mocks = vi.hoisted(() => ({ client: null as QueryClient | null }));
vi.mock("@/stores/businessUnitStore", () => ({
  useBusinessUnitStore: { getState: () => ({ currentBusinessUnit: { id: "bu" } }) },
}));
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQueryClient: () => mocks.client,
  useMutation: (options: unknown) => options,
}));

const request: CreateVanSaleRequest = {
  warehouseId: "van",
  customerId: "customer",
  lineItems: [
    {
      itemId: "item",
      description: "Glass",
      quantity: 1,
      unitPrice: 100,
      discount: 0,
      uomId: "pcs",
    },
  ],
  payments: [{ paymentMethod: "cash", amount: 112 }],
};
const response: VanSaleResponse = {
  success: true,
  data: {
    orderId: "order",
    orderNumber: "SO-1",
    invoiceId: "invoice",
    invoiceNumber: "INV-1",
    totalAmount: 112,
    paymentIds: ["payment"],
    paymentCodes: ["PAY-1"],
    payments: [{ paymentCode: "PAY-1", method: "cash", amount: 112 }],
  },
};

const activeInventory = [...keys.ITEM_INVENTORY_QUERY_KEY, "bu", { warehouseId: "van" }];
const affected = [
  [keys.VAN_ITEMS_QUERY_KEY, "van", "sale", "glass", 1],
  [keys.VAN_ITEMS_QUERY_KEY, "van", "adjustment", "", 1],
  [keys.ITEMS_QUERY_KEY, "item"],
  [keys.ITEM_LOCATIONS_QUERY_KEY, "item", "bu", "warehouses", 1],
  [keys.ITEM_LOCATIONS_QUERY_KEY, "item", "bu", "tree", "van", "ancestor", 1],
  [keys.ITEM_LOCATIONS_QUERY_KEY, "item", "bu", "node", "van", "bin"],
  ["warehouse-locations", "van", "children", "ancestor", 1],
  ["warehouse-locations", "van", "detail", "bin"],
  [keys.STOCK_LEDGER_QUERY_KEY, { warehouseId: "van", itemId: "item" }],
  [keys.INVENTORY_REPORT_QUERY_KEY, { warehouseId: "van" }],
  ["sales-orders", { customerId: "customer", status: "invoiced" }],
  ["sales-orders", "order", "payment-summary"],
  ["invoices", "invoice", "payments"],
  ["customers", "customer", "ledger", {}],
  ["analytics", "overview", {}],
  ["analytics", "commissions", "employee", "month"],
  ["commission", "summary", { employeeId: "employee" }],
];
const unrelated = [
  [...keys.ITEM_INVENTORY_QUERY_KEY, "other-bu", {}],
  [keys.ITEM_LOCATIONS_QUERY_KEY, "other-item", "bu", "node", "van", "bin"],
  ["warehouse-locations", "other-van", "detail", "bin"],
  ["sales-orders", { customerId: "another-customer" }],
  ["invoices", "another-invoice", "payments"],
  ["customers", "another-customer", "ledger", {}],
  ["analytics", "commissions", "another-employee", "month"],
  ["pos-transactions", {}],
];

afterEach(() => vi.unstubAllGlobals());

it.each([true, false])(
  "refreshes only affected data after a successful van checkout (%s)",
  async (success) => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        success
          ? Response.json(response, { status: 201 })
          : Response.json(
              { code: "TRANSACTION_ITEM_INACTIVE", error: "Item is inactive" },
              { status: 409 }
            )
      );
    vi.stubGlobal("fetch", fetch);
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity, retry: false } },
    });
    mocks.client = client;
    const reloadInventory = vi.fn().mockResolvedValue({ onHand: 9 });
    for (const key of [activeInventory, ...affected, ...unrelated])
      client.setQueryData(key, { onHand: 10 });
    const observer = new QueryObserver(client, {
      queryKey: activeInventory,
      queryFn: reloadInventory,
    });
    const unsubscribe = observer.subscribe(() => {});
    const options = useCreateVanSale("employee") as unknown as MutationOptions<
      VanSaleResponse,
      Error,
      CreateVanSaleRequest
    >;
    const mutation = client.getMutationCache().build(client, options);

    try {
      if (success) {
        await expect(mutation.execute(request)).resolves.toEqual(response);
        expect(reloadInventory).toHaveBeenCalledOnce();
        expect(observer.getCurrentResult().data).toEqual({ onHand: 9 });
      } else {
        await expect(mutation.execute(request)).rejects.toMatchObject({
          cause: { code: "TRANSACTION_ITEM_INACTIVE" },
        });
        expect(reloadInventory).not.toHaveBeenCalled();
        expect(observer.getCurrentResult().data).toEqual({ onHand: 10 });
      }
      expect(fetch).toHaveBeenCalledWith(
        "/api/van-sales/process-payment",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify(request),
        })
      );
      for (const key of affected) expect(client.getQueryState(key)?.isInvalidated).toBe(success);
      for (const key of unrelated) expect(client.getQueryState(key)?.isInvalidated).toBe(false);
    } finally {
      unsubscribe();
      client.clear();
    }
  }
);
