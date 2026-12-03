import {
  DELIVERY_NOTES_QUERY_KEY,
  GRNS_QUERY_KEY,
  ITEMS_QUERY_KEY,
  ITEMS_STATS_QUERY_KEY,
  LOAD_LISTS_QUERY_KEY,
  NOTIFICATIONS_QUERY_KEY,
  PICK_LISTS_QUERY_KEY,
  STOCK_BALANCES_QUERY_KEY,
  STOCK_REQUISITIONS_QUERY_KEY,
  STOCK_IN_TRANSIT_QUERY_PREFIXES,
  STOCK_TRANSACTIONS_QUERY_KEY,
} from "@/hooks/queryKeys";
import type { RealtimeQueryKey } from "@/hooks/useRealtimeQueryInvalidation";

export type RealtimeDomainConfig = {
  tables: string[];
  queryKeys: readonly RealtimeQueryKey[];
  schema?: string;
  debounceMs?: number;
  channelKey?: string;
};

export const realtimeDomains = {
  inventory: {
    tables: ["delivery_notes", "delivery_note_items", "pick_lists", "pick_list_items"],
    queryKeys: [DELIVERY_NOTES_QUERY_KEY, PICK_LISTS_QUERY_KEY],
    channelKey: "inventory",
  },
  notifications: {
    tables: ["notifications"],
    queryKeys: [NOTIFICATIONS_QUERY_KEY],
    channelKey: "notifications",
  },
  stock: {
    tables: ["item_warehouse", "stock_transactions", "stock_transaction_items"],
    queryKeys: [
      ITEMS_QUERY_KEY,
      ITEMS_STATS_QUERY_KEY,
      STOCK_TRANSACTIONS_QUERY_KEY,
      STOCK_BALANCES_QUERY_KEY,
    ],
    channelKey: "stock",
  },
  purchasing: {
    tables: [
      "stock_requisitions",
      "stock_requisition_items",
      "load_lists",
      "load_list_items",
      "load_list_sr_items",
      "grns",
      "grn_items",
    ],
    queryKeys: [STOCK_REQUISITIONS_QUERY_KEY, LOAD_LISTS_QUERY_KEY, GRNS_QUERY_KEY],
    channelKey: "purchasing",
  },
  stockInTransit: {
    tables: ["load_lists", "load_list_items"],
    queryKeys: STOCK_IN_TRANSIT_QUERY_PREFIXES,
    channelKey: "stock-in-transit",
  },
} satisfies Record<string, RealtimeDomainConfig>;

export type RealtimeDomainName = keyof typeof realtimeDomains;
