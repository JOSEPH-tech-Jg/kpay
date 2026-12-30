// queue/settlement.consumer.ts
// BullMQ / Redis retry worker with exponential backoff for settlement.

import { logger } from "../logger";

export interface SettlementJob {
  jobId: string;
  paymentId: string;
  rail: string;
  attempt: number;
  maxAttempts: number;
  payload: Record<string, unknown>;
}

export class SettlementConsumer {
  private readonly maxRetries: number;

  constructor(maxRetries = 5) {
    this.maxRetries = maxRetries;
  }

  async process(job: SettlementJob): Promise<void> {
    logger.info({ jobId: job.jobId, paymentId: job.paymentId, rail: job.rail, attempt: job.attempt }, "settlement job processing");

    // Simulate rail settlement (in production calls the appropriate adapter)
    const success = Math.random() > 0.1; // 90% success in sandbox
    if (success) {
      logger.info({ jobId: job.jobId }, "settlement completed");
      return;
    }

    throw new Error(`settlement failed for payment ${job.paymentId}`);
  }

  backoffMs(attempt: number): number {
    // Exponential backoff: 1s, 2s, 4s, 8s, 16s ... capped at 5 min
    return Math.min(1000 * 2 ** (attempt - 1), 300000);
  }

  shouldRetry(attempt: number): boolean {
    return attempt <= this.maxRetries;
  }
}

export default new SettlementConsumer();
