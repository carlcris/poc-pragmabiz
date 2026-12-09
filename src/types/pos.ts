export type PaymentMethod = "cash" | "credit_card" | "debit_card" | "gcash" | "paymaya";
export type POSTransactionStatus = "completed" | "voided" | "refunded";

export interface POSCartItem {
  id: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  quantity: number;
  uom?: string;
  pricingTier?: string;
  pricingTierName?: string;
  unitPrice: number;
  discount: number;
  lineTotal: number;
}

export interface POSPayment {
  method: PaymentMethod;
  amount: number;
  reference?: string;
}

export interface POSTransaction {
  id: string;
  companyId: string;
  transactionNumber: string;
  transactionDate: string;
  customerId?: string;
  customerName?: string;
  items: POSCartItem[];
  subtotal: number;
  totalDiscount: number;
  taxRate: number;
  totalTax: number;
  totalAmount: number;
  payments: POSPayment[];
  amountPaid: number;
  changeAmount: number;
  status: POSTransactionStatus;
  cashierId: string;
  cashierName: string;
  itemCount?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type POSTransactionCreate = {
  customerId?: string;
  warehouseId?: string;
  items: Pick<
    POSCartItem,
    | "itemId"
    | "itemCode"
    | "itemName"
    | "quantity"
    | "pricingTier"
    | "pricingTierName"
    | "unitPrice"
    | "discount"
  >[];
  payments: POSPayment[];
  notes?: string;
};

export type POSTransactionCheckoutResponse = {
  data: Omit<POSTransaction, "customerId" | "customerName" | "notes"> & {
    customerId: string;
    customerName: string;
    notes: string | null;
  };
  integrations: {
    stockTransactionId?: string;
    saleJournalEntryId: string;
    cogsJournalEntryId?: string;
    salesInvoiceId: string;
    salesInvoiceNumber: string;
    invoicePaymentIds: string[];
    invoicePaymentCodes: string[];
  };
};

export interface POSSessionSummary {
  sessionId: string;
  cashierId: string;
  cashierName: string;
  startDate: string;
  endDate?: string;
  totalTransactions: number;
  totalSales: number;
  totalCash: number;
  totalCard: number;
  totalEWallet: number;
  status: "open" | "closed";
}
