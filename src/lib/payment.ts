import type { PaymentMethod } from "@prisma/client";
import { getServerEnv } from "@/lib/env";
import { NotImplementedFeatureError } from "@/lib/errors";

export interface PaymentInitContext {
  orderCode: string;
  totalCentimes: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
}

export interface PaymentInitResult {
  method: PaymentMethod;
  requiresRedirect: boolean;
  redirectUrl?: string;
  initialCodStatus: "UNPAID";
}

export interface PaymentAdapter {
  readonly method: PaymentMethod;
  readonly isActive: boolean;
  initialize(ctx: PaymentInitContext): Promise<PaymentInitResult>;
}

export class CodPaymentAdapter implements PaymentAdapter {
  public readonly method: PaymentMethod = "COD";
  public readonly isActive = true;

  async initialize(_ctx: PaymentInitContext): Promise<PaymentInitResult> {
    return {
      method: "COD",
      requiresRedirect: false,
      initialCodStatus: "UNPAID",
    };
  }
}

export class CmiPaymentAdapter implements PaymentAdapter {
  public readonly method: PaymentMethod = "CMI";

  public get isActive(): boolean {
    const env = getServerEnv();
    return Boolean(env.CMI_MERCHANT_ID && env.CMI_STORE_KEY);
  }

  async initialize(_ctx: PaymentInitContext): Promise<PaymentInitResult> {
    throw new NotImplementedFeatureError(
      "Card payments (CMI) are not enabled yet. Please use Cash on Delivery (COD).",
    );
  }
}

const adapters: Record<PaymentMethod, PaymentAdapter> = {
  COD: new CodPaymentAdapter(),
  CMI: new CmiPaymentAdapter(),
};

export function getPaymentAdapter(method: PaymentMethod): PaymentAdapter {
  return adapters[method];
}
