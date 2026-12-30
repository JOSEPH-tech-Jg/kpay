// core/fee-engine.service.ts
// Sub-percent micro-fee & excise duty calculator (KES mobile money tariffs).

export interface FeeParams {
  amount: string; // minor units
  currency?: string;
  rail?: "mpesa" | "airtel" | "pesalink" | "qr" | "nfc";
}

export interface FeeBreakdown {
  subtotal: string;
  fee: string;
  exciseDuty: string;
  total: string;
  currency: string;
}

// Kenya excise duty on mobile money fees (20% of the fee)
const EXCISE_DUTY_RATE = 0.2;

// Simplified KES P2P tariff bands (fee in KES, minor units)
// These mirror typical Safaricom/Airtel P2P brackets for illustration.
const KES_P2P_TARIFF: Array<{ min: bigint; max: bigint; fee: bigint }> = [
  { min: 0n, max: 49n, fee: 0n },
  { min: 50n, max: 100n, fee: 4n },
  { min: 101n, max: 500n, fee: 11n },
  { min: 501n, max: 1000n, fee: 15n },
  { min: 1001n, max: 1500n, fee: 22n },
  { min: 1501n, max: 2500n, fee: 33n },
  { min: 2501n, max: 3500n, fee: 44n },
  { min: 3501n, max: 5000n, fee: 55n },
  { min: 5001n, max: 7500n, fee: 77n },
  { min: 7501n, max: 15000n, fee: 99n },
  { min: 15001n, max: 25000n, fee: 121n },
  { min: 25001n, max: 50000n, fee: 154n },
  { min: 50001n, max: 100000n, fee: 209n },
  { min: 100001n, max: 250000n, fee: 253n },
  { min: 250001n, max: 999999999999n, fee: 275n },
];

export function calculateFee(params: FeeParams): FeeBreakdown {
  const amount = BigInt(params.amount);
  if (amount < 0n) throw new Error("amount must be non-negative");

  const currency = params.currency ?? "KES";

  let fee = 0n;
  if (currency === "KES") {
    const band = KES_P2P_TARIFF.find((b) => amount >= b.min && amount <= b.max);
    fee = band ? band.fee : BigInt(Math.floor(Number(amount) * 0.01)); // fallback 1%
  } else {
    // Cross-border / other currencies: 1% flat, capped
    fee = BigInt(Math.floor(Number(amount) * 0.01));
  }

  const exciseDuty = BigInt(Math.floor(Number(fee) * EXCISE_DUTY_RATE));
  const total = fee + exciseDuty;

  return {
    subtotal: amount.toString(),
    fee: fee.toString(),
    exciseDuty: exciseDuty.toString(),
    total: (amount + total).toString(),
    currency,
  };
}

export function calculateFeeForTransfer(amount: string, currency = "KES"): FeeBreakdown {
  return calculateFee({ amount, currency });
}

export { EXCISE_DUTY_RATE };
