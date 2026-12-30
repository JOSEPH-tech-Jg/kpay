// fraud/velocity-engine.ts
// SIM-swap detection, device fingerprint & anomaly rules for real-time fraud scoring.

export interface VelocityEvent {
  userId: string;
  phoneNumber: string;
  deviceId: string;
  amount: string;
  ip?: string;
  timestamp?: number;
}

export interface FraudScore {
  score: number; // 0-100
  riskLevel: "low" | "medium" | "high" | "critical";
  triggers: string[];
  recommendedAction: "allow" | "step_up_auth" | "block";
}

export interface RuleResult {
  triggered: boolean;
  weight: number;
  reason: string;
}

const SIM_SWAP_WINDOW_MS = 24 * 60 * 60 * 1000;
const VELOCITY_WINDOW_MS = 60 * 60 * 1000;
const MAX_TXNS_PER_HOUR = 10;
const MAX_AMOUNT_PER_HOUR = 500000; // minor units (KES 5,000)

export class VelocityEngine {
  private events: VelocityEvent[] = [];
  private simSwapEvents: Array<{ phoneNumber: string; deviceId: string; ts: number }> = [];

  record(event: VelocityEvent): void {
    this.events.push({ ...event, timestamp: event.timestamp ?? Date.now() });
  }

  recordSimSwap(phoneNumber: string, deviceId: string): void {
    this.simSwapEvents.push({ phoneNumber, deviceId, ts: Date.now() });
  }

  score(input: VelocityEvent): FraudScore {
    const now = Date.now();
    const triggers: string[] = [];
    let weight = 0;

    // 1. Velocity: number of transactions in last hour
    const hourAgo = now - VELOCITY_WINDOW_MS;
    const recent = this.events.filter((e) => e.userId === input.userId && e.timestamp! >= hourAgo);
    if (recent.length >= MAX_TXNS_PER_HOUR) {
      triggers.push("high_velocity_txn_count");
      weight += 30;
    }

    // 2. Velocity: total amount in last hour
    const totalAmount = recent.reduce((acc, e) => acc + BigInt(e.amount), 0n);
    if (totalAmount > BigInt(MAX_AMOUNT_PER_HOUR)) {
      triggers.push("high_velocity_amount");
      weight += 30;
    }

    // 3. Device change / new device
    const sameUserDiffDevice = this.events.some(
      (e) => e.userId === input.userId && e.deviceId !== input.deviceId,
    );
    if (sameUserDiffDevice) {
      triggers.push("device_change");
      weight += 25;
    }

    // 4. SIM-swap indicator: recent device change on same phone
    const recentSimSwap = this.simSwapEvents.some(
      (e) => e.phoneNumber === input.phoneNumber && now - e.ts < SIM_SWAP_WINDOW_MS,
    );
    if (recentSimSwap) {
      triggers.push("recent_sim_swap");
      weight += 40;
    }

    // 5. Large single amount
    if (BigInt(input.amount) > BigInt(100000)) {
      triggers.push("large_amount");
      weight += 15;
    }

    const score = Math.min(100, weight);
    let riskLevel: FraudScore["riskLevel"] = "low";
    let recommendedAction: FraudScore["recommendedAction"] = "allow";
    if (score >= 70) {
      riskLevel = "critical";
      recommendedAction = "block";
    } else if (score >= 40) {
      riskLevel = "high";
      recommendedAction = "step_up_auth";
    } else if (score >= 20) {
      riskLevel = "medium";
    }

    logger.info({ userId: input.userId, score, riskLevel, triggers }, "fraud score computed");

    return { score, riskLevel, triggers, recommendedAction };
  }

  reset(): void {
    this.events = [];
    this.simSwapEvents = [];
  }
}

export const velocityEngine = new VelocityEngine();
