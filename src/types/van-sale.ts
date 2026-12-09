export type VanSalePaymentMethod =
  | "cash"
  | "check"
  | "credit_card"
  | "bank_transfer"
  | "gcash"
  | "paymaya"
  | "other";

export type CreateVanSaleRequest = {
  customerId: string;
  warehouseId: string;
  lineItems: {
    itemId: string;
    description: string;
    quantity: number;
    uomId: string;
    unitPrice: number;
    discount: number;
  }[];
  payments: { paymentMethod: VanSalePaymentMethod; amount: number; reference?: string }[];
  notes?: string;
};

export type VanSaleResponse = {
  success: true;
  data: {
    orderId: string;
    orderNumber: string;
    invoiceId: string;
    invoiceNumber: string;
    paymentIds: string[];
    paymentCodes: string[];
    payments: { paymentCode: string; method: string; amount: number }[];
    totalAmount: number;
  };
};
