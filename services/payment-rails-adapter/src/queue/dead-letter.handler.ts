// queue/dead-letter.handler.ts
// Alerts & manual review queue for stuck telecom transactions.

import { logger } from "../logger";

export interface DeadLetterEntry {
  jobId: string;
  paymentId: string;
  rail: string;
  reason: string;
  failedAt: string;
  attempts: number;
}

export class DeadLetterHandler {
  private queue: DeadLetterEntry[] = [];

  handle(entry: Omit<DeadLetterEntry, "failedAt">): void {
    const record: DeadLetterEntry = { ...entry, failedAt: new Date().toISOString() };
    this.queue.push(record);
    logger.error(
      { jobId: record.jobId, paymentId: record.paymentId, rail: record.rail, reason: record.reason },
      "dead letter: payment stuck, queued for manual review",
    );
    // In production: push to alert channel (PagerDuty/Slack) + admin dashboard
  }

  list(): DeadLetterEntry[] {
    return [...this.queue];
  }

  clear(): void {
    this.queue = [];
  }
}

export default new DeadLetterHandler();
