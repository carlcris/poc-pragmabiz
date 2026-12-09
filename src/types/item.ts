import type { InventoryPreviewUnit } from "./item-inventory";
import type { ItemCategoryExpirationSettings } from "./item-category";

export type ItemType = "raw_material" | "finished_good" | "asset" | "service";

export type ItemDimensions = {
  width?: number;
  height?: number;
  unit?: string;
  length?: number;
};

export type ItemUnitOption = {
  id: string;
  itemId: string;
  uomId: string;
  uomCode: string;
  uomName: string;
  uomSymbol?: string;
  optionLabel?: string;
  displayLabel: string;
  qtyPerUnit: number;
  barcode: string;
  isBase: boolean;
  isDefault: boolean;
  isActive: boolean;
  sortOrder: number;
};

export type ItemUnitOptionWithInventoryPreview = ItemUnitOption & {
  isInventoryPreview: boolean;
};

export type ItemInventoryPreviewErrorCode =
  | "INVENTORY_PREVIEW_INVALID_REQUEST"
  | "INVENTORY_PREVIEW_FORBIDDEN"
  | "INVENTORY_PREVIEW_NOT_FOUND"
  | "INVENTORY_PREVIEW_INELIGIBLE";

export type ItemCustomFields = Record<string, unknown>;

export type ItemPriceTier = {
  id: string;
  priceTier: string;
  priceTierName: string;
  price: number;
  currencyCode: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  isActive: boolean;
};

export type ItemMaterial = "polystyrene" | "wood";

export type Item = {
  id: string;
  companyId: string;
  code: string;
  primaryBarcode?: string;
  primaryBarcodeUnitOptionId?: string;
  unitOptions?: ItemUnitOption[];
  supplierCode?: string | null;
  sop?: number | null;
  name: string;
  chineseName?: string;
  description: string;
  dimensions?: ItemDimensions | null;
  itemType: ItemType;
  /** What the item is made of, where that changes pricing. Null when unclassified. */
  material: ItemMaterial | null;
  customFields?: ItemCustomFields | null;
  uom: string;
  uomId: string;
  category: string;
  purchasePrice: number;
  importCost?: number | null;
  importCurrency?: string | null;
  listPrice: number;
  defaultPriceTier?: string | null;
  priceTiers?: ItemPriceTier[];
  onHand?: number;
  allocated?: number;
  available?: number;
  putawayQty?: number;
  reorderLevel: number;
  reorderQty: number;
  maxStockLevel: number;
  imageUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ItemDetail = Omit<
  Item,
  "purchasePrice" | "importCost" | "importCurrency" | "listPrice"
> & {
  inventoryPreviewUnit: InventoryPreviewUnit | null;
  categoryExpiration: (ItemCategoryExpirationSettings & { categoryId: string }) | null;
  purchasePrice: number | null;
  importCost: number | null;
  importCurrency: string | null;
  listPrice: number | null;
};

export type CreateItemRequest = {
  companyId: string;
  code: string;
  supplierCode?: string | null;
  sop?: number | null;
  name: string;
  chineseName?: string;
  description: string;
  dimensions?: ItemDimensions | null;
  itemType: ItemType;
  uom: string;
  category: string;
  purchasePrice: number;
  importCost?: number | null;
  importCurrency?: string | null;
  listPrice: number;
  reorderLevel: number;
  reorderQty: number;
  imageUrl?: string;
  isActive: boolean;
};

export type UpdateItemRequest = {
  supplierCode?: string | null;
  sop?: number | null;
  name?: string;
  chineseName?: string;
  description?: string;
  dimensions?: ItemDimensions | null;
  itemType?: ItemType;
  uom?: string;
  category?: string;
  purchasePrice?: number;
  importCost?: number | null;
  importCurrency?: string | null;
  listPrice?: number;
  reorderLevel?: number;
  reorderQty?: number;
  imageUrl?: string;
  isActive?: boolean;
};

export type UpdateItemActivationRequest = {
  isActive: boolean;
};

export type ItemActivationResponse = {
  data: {
    id: string;
    isActive: boolean;
  };
};

export type ItemActivationErrorCode =
  | "ITEM_ACTIVATION_INVALID_REQUEST"
  | "ITEM_ACTIVATION_UNAUTHORIZED"
  | "ITEM_ACTIVATION_FORBIDDEN"
  | "ITEM_ACTIVATION_NOT_FOUND"
  | "ITEM_ACTIVATION_FAILED";

export type UpsertItemCustomFieldRequest = {
  key: string;
  value: string;
  originalKey?: string;
};

export type ItemCustomFieldsResponse = {
  data: {
    customFields: ItemCustomFields;
  };
};

export type ItemsListResponse = {
  data: Item[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type ItemResponse = {
  data: ItemDetail;
  capabilities?: {
    canViewPricingDetails?: boolean;
    canViewSop?: boolean;
    canEditSop?: boolean;
  };
};

export type CreateItemResponse = {
  data: Item;
};

export type ItemFilters = {
  search?: string;
  category?: string;
  itemType?: ItemType;
  isActive?: boolean;
  page?: number;
  limit?: number;
};
