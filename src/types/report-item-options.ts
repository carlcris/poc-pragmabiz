export const REPORT_ITEM_SELECTION_LIMIT = 100;

export type ReportItemOption = {
  id: string;
  code: string;
  name: string;
};

export type ReportItemOptionsResponse = {
  data: ReportItemOption[];
  hasMore: boolean;
};
