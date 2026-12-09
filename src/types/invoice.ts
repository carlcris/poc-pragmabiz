import type {
  FrameQuotationComponent,
  FrameQuotationConfiguration,
  FrameQuotationMatLayer,
  FrameQuotationSize,
} from "@/types/quotation";

export type InvoiceStatus = "draft" | "sent" | "paid" | "partially_paid" | "overdue" | "cancelled";

export interface InvoiceLineItem {
  id: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  description: string;
  quantity: number;
  uomId: string;
  uomCode?: string;
  pricingTier?: string;
  pricingTierName?: string;
  unitPrice: number;
  discount: number; // Percentage
  taxRate: number; // Percentage
  lineTotal: number;
  frameConfiguration?: FrameQuotationConfiguration | null;
  frameComponents?: FrameQuotationComponent[];
  matLayers?: FrameQuotationMatLayer[];
  frameSizes?: FrameQuotationSize[];
}

// Commission split for invoices with multiple sales agents
export interface InvoiceEmployeeCommission {
  employeeId: string;
  employeeName: string;
  commissionSplitPercentage: number; // e.g., 50.00 = 50%
  commissionAmount: number;
}

export interface Invoice {
  id: string;
  companyId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  salesOrderId?: string; // Optional reference to sales order
  salesOrderNumber?: string;
  warehouseId?: string; // Warehouse for stock validation
  warehouseName?: string;
  locationId?: string;
  locationCode?: string;
  locationName?: string;
  invoiceDate: string;
  dueDate: string;
  status: InvoiceStatus;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  totalAmount: number;
  amountPaid: number;
  amountDue: number;
  billingAddress: string;
  billingCity: string;
  billingState: string;
  billingPostalCode: string;
  billingCountry: string;
  paymentTerms: string;
  notes: string;

  // Sales Analytics fields
  primaryEmployeeId?: string; // Main sales agent
  primaryEmployeeName?: string; // For display purposes
  commissionTotal: number; // Total commission for all agents
  commissionSplitCount: number; // Number of agents sharing commission
  commissionSplits?: InvoiceEmployeeCommission[]; // Details of commission split

  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type CreateInvoiceRequest = {
  customerId: string;
  warehouseId?: string;
  locationId?: string;
  salesOrderId?: string;
  invoiceDate: string;
  dueDate: string;
  lineItems: Omit<InvoiceLineItem, "id" | "itemCode" | "itemName" | "uomCode" | "lineTotal">[];
  billingAddress: string;
  billingCity: string;
  billingState: string;
  billingPostalCode: string;
  billingCountry: string;
  paymentTerms: string;
  notes: string;

  // Sales agent(s) assignment
  primaryEmployeeId?: string;
};

export type UpdateInvoiceRequest = Partial<
  Omit<CreateInvoiceRequest, "salesOrderId" | "primaryEmployeeId">
>;

export type CreateInvoiceResponse = { id: string; invoiceNumber: string };
export type UpdateInvoiceResponse = { success: true };

export interface InvoiceFilters {
  search?: string;
  status?: InvoiceStatus | "all";
  customerId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export interface RecordPaymentRequest {
  invoiceId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  reference: string;
  notes: string;
}

export interface InvoicePayment {
  id: string;
  invoiceId: string;
  paymentCode: string;
  paymentDate: string;
  amount: number;
  paymentMethod: string;
  reference?: string;
  notes?: string;
  createdAt: string;
  createdBy: string;
}
