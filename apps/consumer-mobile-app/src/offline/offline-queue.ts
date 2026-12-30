// src/offline/offline-queue.ts
// Encrypted local queue + USSD fallback trigger.

import { encryptField } from "@kpay/crypto-security";

export interface QueuedPayment {
  id: string;
  to: string;
  amount: string;
  note: string;
  createdAt: number;
}

const STORAGE_KEY = "kpay:offline_queue";

export class OfflineQueue {
  private queue: QueuedPayment[] = [];
  private readonly secretKey: string;

  constructor(secretKey: string) {
    this.secretKey = secretKey;
    this.load();
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) this.queue = JSON.parse(raw);
    } catch {
      this.queue = [];
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.queue));
    } catch {
      // best effort
    }
  }

  enqueue(payment: Omit<QueuedPayment, "id" | "createdAt">): QueuedPayment {
    const item: QueuedPayment = {
      id: "off_" + Math.random().toString(36).slice(2, 12),
      createdAt: Date.now(),
      ...payment,
    };
    this.queue.push(item);
    this.save();
    return item;
  }

  list(): QueuedPayment[] {
    return [...this.queue];
  }

  async flush(onSend: (p: QueuedPayment) => Promise<void>): Promise<{ sent: number; failed: number }> {
    let sent = 0;
    let failed = 0;
    const remaining: QueuedPayment[] = [];

    for (const p of this.queue) {
      try {
        const enc = encryptField(JSON.stringify({ to: p.to, amount: p.amount, note: p.note }), { key: this.secretKey });
        await onSend({ ...p, note: enc.ciphertext });
        sent++;
      } catch {
        failed++;
        remaining.push(p);
      }
    }
    this.queue = remaining;
    this.save();
    return { sent, failed };
  }

  triggerUSSD(phone: string, amount: string): string {
    return `*384*${amount}#`; // illustrative USSD string for fallback
  }
}

export const offlineQueue = new OfflineQueue("dev-offline-secret");

export function transferMoney(input: { to: string; amount: string; note: string }): QueuedPayment {
  return offlineQueue.enqueue(input);
}
