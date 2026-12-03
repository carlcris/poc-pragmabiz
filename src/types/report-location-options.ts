export const REPORT_LOCATION_SELECTION_LIMIT = 100;
export const REPORT_LOCATION_SEARCH_MAX_LENGTH = 100;

export type ReportLocationOption = {
  id: string;
  warehouseId: string;
  warehouseName: string | null;
  code: string;
  name: string | null;
  locationNamePath: string;
};

export type ReportLocationOptionsResponse = {
  data: ReportLocationOption[];
  hasMore: boolean;
};
