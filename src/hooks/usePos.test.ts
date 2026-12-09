import { QueryClient, QueryObserver, type MutationOptions } from "@tanstack/react-query";
import { beforeEach, expect, it, vi } from "vitest";
import { useCreatePOSTransaction } from "./usePos";
import * as keys from "./queryKeys";
import type { POSTransactionCheckoutResponse, POSTransactionCreate } from "@/types/pos";

const mocks = vi.hoisted(() => ({
  client: null as QueryClient | null,
  createTransaction: vi.fn(),
}));
vi.mock("@/lib/api/pos", () => ({ posApi: { createTransaction: mocks.createTransaction } }));
vi.mock("@/stores/businessUnitStore", () => ({
  useBusinessUnitStore: { getState: () => ({ currentBusinessUnit: { id: "bu" } }) },
}));
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQueryClient: () => mocks.client,
  useMutation: (options: unknown) => options,
}));

const request: POSTransactionCreate = {
  warehouseId: "warehouse",
  customerId: "customer",
  items: [
    {
      itemId: "item",
      itemCode: "ITEM",
      itemName: "Item",
      quantity: 1,
      unitPrice: 120,
      discount: 0,
    },
  ],
  payments: [{ method: "cash", amount: 120 }],
};

const checkedOut: POSTransactionCheckoutResponse = {
  data: {
    id: "sale",
    companyId: "company",
    transactionNumber: "POS-1",
    transactionDate: "2026-12-08",
    customerId: "customer",
    customerName: "Customer",
    items: [{ ...request.items[0], id: "sale-line", lineTotal: 120 }],
    subtotal: 120,
    totalDiscount: 0,
    taxRate: 12,
    totalTax: 12.86,
    totalAmount: 120,
    payments: request.payments,
    amountPaid: 120,
    changeAmount: 0,
    status: "completed",
    cashierId: "user",
    cashierName: "User",
    notes: null,
    createdAt: "2026-12-08",
    updatedAt: "2026-12-08",
  },
  integrations: {
    stockTransactionId: "movement",
    saleJournalEntryId: "journal",
    salesInvoiceId: "invoice",
    salesInvoiceNumber: "INV-1",
    invoicePaymentIds: ["payment"],
    invoicePaymentCodes: ["PAY-1"],
  },
};

const inventoryPage = [
  ...keys.ITEM_INVENTORY_QUERY_KEY,
  "bu",
  { warehouseId: "warehouse", page: 1 },
];
const affectedKeys = [
  ["pos-transactions", {}],
  ["invoices", { customerId: "customer", status: "paid" }],
  ["invoices", "invoice", "payments"],
  ["customers", "customer", "ledger", {}],
  ["analytics", "overview", {}],
  [keys.ITEMS_QUERY_KEY, "item"],
  [keys.ITEMS_STATS_QUERY_KEY, { warehouseId: "warehouse" }],
  [keys.ITEMS_STOCK_QUERY_KEY, { warehouseId: "warehouse", isActive: true }],
  [
    keys.ITEMS_QUERY_KEY,
    "item",
    keys.ITEM_QUANTITY_COMPOSITION_QUERY_KEY,
    "bu",
    { warehouseId: "warehouse", quantityType: "on_hand" },
  ],
  [keys.ITEM_LOCATIONS_QUERY_KEY, "item", "bu", "warehouses", 1],
  [keys.ITEM_LOCATIONS_QUERY_KEY, "item", "bu", "tree", "warehouse", "ancestor", 1],
  [keys.ITEM_LOCATIONS_QUERY_KEY, "item", "bu", "node", "warehouse", "location"],
  ["warehouse-locations", "warehouse", "children", "ancestor", 1],
  ["warehouse-locations", "warehouse", "detail", "location"],
  [keys.STOCK_LEDGER_QUERY_KEY, { itemId: "item", warehouseId: "warehouse" }],
  [keys.STOCK_TRANSACTIONS_QUERY_KEY, "bu", {}],
  [keys.ITEM_LOCATION_BATCH_REPORT_QUERY_KEY, { warehouseId: "warehouse", itemIds: ["item"] }],
  [keys.WAREHOUSE_DASHBOARD_QUERY_KEY, "bu"],
  [keys.VAN_ITEMS_QUERY_KEY, "warehouse", "sale", "", 1],
  [keys.VAN_ITEMS_QUERY_KEY, "warehouse", "adjustment", "", 1],
];
const unrelatedKeys = [
  ["invoices", "other-invoice", "payments"],
  ["customers", "other-customer", "ledger", {}],
  [...keys.ITEM_INVENTORY_QUERY_KEY, "bu", { warehouseId: "other-warehouse" }],
  [keys.ITEMS_QUERY_KEY, "other-item"],
  [keys.ITEMS_QUERY_KEY, "item", keys.ITEM_PACKAGES_QUERY_KEY],
  [keys.ITEM_LOCATIONS_QUERY_KEY, "item", "bu", "node", "other-warehouse", "location"],
  ["warehouse-locations", "other-warehouse", "detail", "location"],
  [keys.STOCK_LEDGER_QUERY_KEY, { itemId: "other-item", warehouseId: "warehouse" }],
  [keys.STOCK_IN_TRANSIT_QUERY_KEY, "bu"],
  [keys.WAREHOUSE_DASHBOARD_QUERY_KEY, "other-bu"],
  [keys.VAN_ITEMS_QUERY_KEY, "other-warehouse", "sale", "", 1],
];

beforeEach(() => vi.clearAllMocks());

it.each([true, false])(
  "refreshes only checkout consumers and only after a commit (success: %s)",
  async (success) => {
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity, retry: false } },
    });
    mocks.client = client;
    const fetchInventory = vi.fn().mockResolvedValue({ onHand: 9 });
    for (const key of [inventoryPage, ...affectedKeys, ...unrelatedKeys])
      client.setQueryData(key, { onHand: 10 });
    const observer = new QueryObserver(client, {
      queryKey: inventoryPage,
      queryFn: fetchInventory,
    });
    const unsubscribe = observer.subscribe(() => {});
    const options = useCreatePOSTransaction() as unknown as MutationOptions<
      POSTransactionCheckoutResponse,
      Error,
      POSTransactionCreate,
      string | undefined
    >;
    const mutation = client.getMutationCache().build(client, options);

    try {
      if (success) {
        mocks.createTransaction.mockResolvedValueOnce(checkedOut);
        await mutation.execute(request);
        expect(fetchInventory).toHaveBeenCalledTimes(1);
        expect(observer.getCurrentResult().data).toEqual({ onHand: 9 });
      } else {
        const rejectedSale = new Error("Inactive item", {
          cause: { code: "TRANSACTION_ITEM_INACTIVE" },
        });
        mocks.createTransaction.mockRejectedValueOnce(rejectedSale);
        await expect(mutation.execute(request)).rejects.toBe(rejectedSale);
        expect(fetchInventory).not.toHaveBeenCalled();
        expect(observer.getCurrentResult().data).toEqual({ onHand: 10 });
      }
      for (const key of affectedKeys)
        expect(client.getQueryState(key)?.isInvalidated).toBe(success);
      for (const key of unrelatedKeys) expect(client.getQueryState(key)?.isInvalidated).toBe(false);
    } finally {
      unsubscribe();
      client.clear();
    }
  }
);
