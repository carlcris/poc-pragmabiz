import type { ItemUnitOption } from "@/types/item";
import type { DeliveryNoteWarehouse } from "@/types/delivery-note";

export type PickListStatus = "pending" | "in_progress" | "paused" | "cancelled" | "done";

export type PickListItem = {
  id: string;
  company_id: string;
  pick_list_id: string;
  dn_item_id: string;
  sr_id: string;
  sr_item_id: string;
  item_id: string;
  item_unit_option_id?: string | null;
  uom_id: string;
  suggested_pick_location_id: string | null;
  suggested_pick_batch_code: string | null;
  suggested_pick_batch_received_at: string | null;
  suggested_batch_location_sku?: string | null;
  suggested_pick_location?:
    | {
        id: string;
        warehouse_id: string;
        location_path: string;
        location_name_path: string;
        code: string | null;
        name: string | null;
        warehouse?:
          | {
              id: string;
              warehouse_code: string;
            }
          | {
              id: string;
              warehouse_code: string;
            }[]
          | null;
      }
    | {
        id: string;
        warehouse_id: string;
        location_path: string;
        location_name_path: string;
        code: string | null;
        name: string | null;
        warehouse?:
          | {
              id: string;
              warehouse_code: string;
            }
          | {
              id: string;
              warehouse_code: string;
            }[]
          | null;
      }[]
    | null;
  allocated_qty: number;
  picked_qty: number;
  short_qty: number;
  created_at: string;
  updated_at: string;
  items?: {
    item_name: string | null;
    item_code: string | null;
  } | null;
  units_of_measure?: {
    symbol: string | null;
    name: string | null;
  } | null;
  item_unit_options?: ItemUnitOption | ItemUnitOption[] | null;
  delivery_note_items?:
    | {
        id: string;
        fulfilling_warehouse_id: string;
        fulfilling_warehouse?: DeliveryNoteWarehouse | null;
      }
    | {
        id: string;
        fulfilling_warehouse_id: string;
        fulfilling_warehouse?: DeliveryNoteWarehouse | null;
      }[]
    | null;
};

export type DeliveryNoteItemPick = {
  id: string;
  company_id: string;
  dn_id: string;
  delivery_note_item_id: string;
  pick_list_item_id?: string | null;
  pick_list_id: string;
  item_id: string;
  source_warehouse_id: string;
  picked_location_id: string;
  picked_location_name_path?: string | null;
  source_warehouse?: { warehouse_name: string; warehouse_code: string } | null;
  picked_batch_code: string;
  picked_batch_received_at: string;
  batch_location_sku?: string | null;
  picked_qty: number;
  dispatched_qty: number;
  picker_user_id: string | null;
  picked_at: string;
  is_mismatch_warning_acknowledged: boolean;
  mismatch_reason: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
};

export type PickListAssignee = {
  company_id: string;
  pick_list_id: string;
  user_id: string;
  assigned_at: string;
  assigned_by: string | null;
  users?: {
    id: string;
    email: string;
    first_name: string | null;
    last_name: string | null;
  } | null;
};

export type PickList = {
  id: string;
  company_id: string;
  business_unit_id: string | null;
  dn_id: string;
  pick_list_no: string;
  status: PickListStatus;
  notes: string | null;
  cancel_reason: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_by: string | null;
  updated_at: string;
  delivery_notes?: {
    id: string;
    dn_no: string;
    status: string;
    requesting_business_unit_id: string;
    fulfilling_business_unit_id: string;
    requesting_warehouse_id: string | null;
    fulfilling_warehouse_id: string | null;
    fulfilling_warehouses: DeliveryNoteWarehouse[];
  } | null;
  pick_list_items?: PickListItem[];
  delivery_note_item_picks?: DeliveryNoteItemPick[];
  pick_list_assignees?: PickListAssignee[];
};

export type PickListListResponse = {
  data: PickList[];
};

export type PickListBatchAllocationMode = "single_sufficient" | "split";

export type CreatePickListPayload = {
  dnId: string;
  pickerUserIds: string[];
  notes?: string;
  batchAllocationMode?: PickListBatchAllocationMode;
  locationScopes?: Array<{ warehouseId: string; locationId: string }>;
};

export type UpdatePickListStatusPayload = {
  status: PickListStatus;
  reason?: string;
};

export type UpdatePickListItemsPayload = {
  items?: Array<{
    pickListItemId: string;
    pickedQty: number;
  }>;
  pickRows?: Array<{
    pickRowId?: string;
    pickListItemId: string;
    deliveryNoteItemId: string;
    batchLocationSku?: string;
    pickedLocationId: string;
    pickedBatchCode: string;
    pickedBatchReceivedAt: string;
    pickedQty: number;
    isMismatchWarningAcknowledged?: boolean;
    mismatchReason?: string | null;
  }>;
};
