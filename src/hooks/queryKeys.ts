export const DELIVERY_NOTES_QUERY_KEY = "delivery-notes";
export const DELIVERY_NOTE_ALLOCATION_AVAILABILITY_QUERY_KEY = "allocation-availability";
export const PICK_LISTS_QUERY_KEY = "pick-lists";
export const WAREHOUSE_DASHBOARD_QUERY_KEY = "warehouse-dashboard";
export const OPERATIONS_OVERVIEW_QUERY_SEGMENT = "operations-overview";
export const NOTIFICATIONS_QUERY_KEY = "notifications";
export const ITEMS_QUERY_KEY = "items";
export const ITEM_INVENTORY_QUERY_KEY = [ITEMS_QUERY_KEY, "inventory"] as const;
export const ITEM_QUANTITY_COMPOSITION_QUERY_KEY = "quantity-composition";
export const ITEM_PACKAGES_QUERY_KEY = "packages";
export const ITEMS_STATS_QUERY_KEY = "items-stats";
export const ITEMS_STOCK_QUERY_KEY = "items-stock";
export const ITEM_LOCATIONS_QUERY_KEY = "item-locations";
export const STOCK_ADJUSTMENT_BATCH_LOCATIONS_QUERY_KEY = "stock-adjustment-batch-locations";
export const STOCK_TRANSACTIONS_QUERY_KEY = "stock-transactions";
export const STOCK_BALANCES_QUERY_KEY = "stock-balances";
export const STOCK_REQUESTS_QUERY_KEY = "stock-requests";
export const STOCK_REQUISITIONS_QUERY_KEY = "stockRequisitions";
export const PURCHASE_ON_ORDER_QUERY_KEY = "purchaseOnOrder";
export const LOAD_LISTS_QUERY_KEY = "loadLists";
export const STOCK_IN_TRANSIT_QUERY_KEY = "stock-in-transit";
export const STOCK_IN_TRANSIT_QUERY_PREFIXES = [
  ITEM_INVENTORY_QUERY_KEY,
  [STOCK_IN_TRANSIT_QUERY_KEY],
] as const;
export const GRNS_QUERY_KEY = "grns";
export const PUTAWAY_TASKS_QUERY_KEY = "putaway-tasks";
export const REORDER_ALERTS_QUERY_KEY = "reorderAlerts";
export const REORDER_STATISTICS_QUERY_KEY = "reorderStatistics";
export const REORDER_SUGGESTIONS_QUERY_KEY = "reorderSuggestions";
export const REORDER_STOCK_LEVELS_QUERY_KEY = "stockLevels";
export const INVENTORY_REPORT_QUERY_KEY = "inventory-report";
export const ITEM_LOCATION_BATCH_REPORT_QUERY_KEY = "item-location-batch-report";
export const REPORT_LOCATION_OPTIONS_QUERY_SCOPE = "report-options";
export const STOCK_AGING_REPORT_QUERY_KEY = "stock-aging-report";
export const STOCK_MOVEMENT_REPORT_QUERY_KEY = "stock-movement-report";
export const PRODUCT_MOVEMENT_REPORT_QUERY_KEY = "product-movement-report";
export const STOCK_LEDGER_QUERY_KEY = "stock-ledger";
export const INVENTORY_RESERVATIONS_QUERY_KEY = "inventory-reservations";
export const USER_PROFILE_QUERY_KEY = "user-profile";
export const VAN_ITEMS_QUERY_KEY = "vanItems";

export const EXPIRED_BATCHES_REPORT_QUERY_KEY = "expired-batches-report";
