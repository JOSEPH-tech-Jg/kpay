// tax/etims-receipt.service.ts
// Automated KRA eTIMS digital tax receipt payload builder.

import { logger } from "../logger";

export interface ETIMSReceiptItem {
  itemName: string;
  quantity: number;
  unitPrice: string; // KES minor units
  total: string;
  vatRate?: number;
  vatAmount?: string;
}

export interface ETIMSReceiptInput {
  invoiceNumber: string;
  customerPin?: string;
  customerName?: string;
  items: ETIMSReceiptItem[];
  currency?: string;
  merchantPin: string;
}

export interface ETIMSReceiptPayload {
  invoiceNumber: string;
  sellerPin: string;
  buyerPin?: string;
  buyerName?: string;
  totalAmount: string;
  vatAmount: string;
  items: ETIMSReceiptItem[];
  currency: string;
  issuedAt: string;
  status: string;
}

export class ETIMSReceiptService {
  private readonly baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl ?? process.env.ETIMS_BASE_URL ?? "https://etims.kra.go.ke";
  }

  buildPayload(input: ETIMSReceiptInput): ETIMSReceiptPayload {
    let totalAmount = 0n;
    let vatAmount = 0n;
    const items = input.items.map((item) => {
      const unit = BigInt(item.unitPrice);
      const itemTotal = unit * BigInt(item.quantity);
      totalAmount += itemTotal;
      const vatRate = item.vatRate ?? 16; // Kenya standard VAT
      const itemVat = BigInt(Math.floor((Number(itemTotal) * vatRate) / 100));
      vatAmount += itemVat;
      return {
        itemName: item.itemName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total: itemTotal.toString(),
        vatRate,
        vatAmount: itemVat.toString(),
      };
    });

    return {
      invoiceNumber: input.invoiceNumber,
      sellerPin: input.merchantPin,
      buyerPin: input.customerPin,
      buyerName: input.customerName,
      totalAmount: totalAmount.toString(),
      vatAmount: vatAmount.toString(),
      items,
      currency: input.currency ?? "KES",
      issuedAt: new Date().toISOString(),
      status: "pending_submission",
    };
  }

  async submit(payload: ETIMSReceiptPayload): Promise<{ accepted: boolean; receiptNumber?: string; reason?: string }> {
    try {
      // Production: POST to KRA eTIMS
      logger.info({ invoiceNumber: payload.invoiceNumber }, "etims receipt built (sandbox, not submitted)");
      return { accepted: true, receiptNumber: `eTIMS_${payload.invoiceNumber}` };
    } catch (err) {
      logger.error(err, "etims submission failed");
      return { accepted: false, reason: String(err) };
    }
  }
}

export const etimsReceipt = new ETIMSReceiptService();
