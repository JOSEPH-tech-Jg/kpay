// bridge.ts
// PostMessage / WebView RPC client for the KPay Mini-App sandbox bridge.

import type {
  BridgeRequest,
  BridgeResponse,
  BridgeMethod,
  MiniAppEvent,
} from "@kpay/shared-types";

export interface BridgeOptions {
  /** Origin of the host webview (for targetOrigin validation). */
  targetOrigin?: string;
  /** Optional timeout in ms for RPC calls awaiting a response. Default 30000. */
  timeoutMs?: number;
}

export interface PendingCall {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * KPayMiniAppBridge exposes a typed RPC client that third-party Mini-Apps
 * install to communicate with the host consumer app / merchant POS webview.
 *
 * Transport: window.postMessage (cross-origin aware) with an in-memory
 * request/response correlation map keyed by message id.
 */
export class KPayMiniAppBridge {
  private readonly targetOrigin: string;
  private readonly timeoutMs: number;
  private readonly pending = new Map<string, PendingCall>();
  private readonly eventHandlers = new Map<string, Set<(payload: unknown) => void>>();
  private readonly rawHandlers = new Set<(event: MessageEvent) => void>();

  constructor(opts: BridgeOptions = {}) {
    this.targetOrigin = opts.targetOrigin ?? "*";
    this.timeoutMs = opts.timeoutMs ?? 30000;
    this.attach();
  }

  private attach(): void {
    const handler = (event: MessageEvent) => {
      // Only accept messages from our expected origin unless wildcard.
      if (this.targetOrigin !== "*" && event.origin !== this.targetOrigin) {
        return;
      }
      const data = event.data as { type?: string } | undefined;
      if (!data || data.type !== "kpay:bridge:response" && data.type !== "kpay:bridge:event") {
        return;
      }
      for (const h of this.rawHandlers) h(event);
      if (data.type === "kpay:bridge:response") {
        this.handleResponse(data as BridgeResponse & { type: string });
      } else if (data.type === "kpay:bridge:event") {
        this.handleEvent(data as MiniAppEvent & { type: string });
      }
    };
    window.addEventListener("message", handler);
  }

  private handleResponse(resp: BridgeResponse & { type: string }): void {
    const call = this.pending.get(resp.id);
    if (!call) return;
    this.pending.delete(resp.id);
    clearTimeout(call.timer);
    if (resp.ok) {
      call.resolve(resp.result);
    } else {
      call.reject(new Error(resp.error?.message ?? "bridge error"));
    }
  }

  private handleEvent(event: MiniAppEvent & { type: string }): void {
    const handlers = this.eventHandlers.get(event.type);
    if (!handlers) return;
    for (const h of handlers) h(event.payload);
  }

  /**
   * Send a typed RPC request and await the host response.
   */
  async call<T = unknown>(method: BridgeMethod, params?: Record<string, unknown>): Promise<T> {
    const id = "rpc_" + crypto.randomUUID?.() ?? Math.random().toString(36).slice(2);
    const request: BridgeRequest = {
      id,
      method,
      params,
      appId: "", // filled by host on registration
      timestamp: new Date().toISOString(),
    };

    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`bridge timeout: ${method}`));
      }, this.timeoutMs);

      this.pending.set(id, { resolve: (resolve as (v: unknown) => void), reject, timer });

      window.parent?.postMessage(
        { type: "kpay:bridge:request", ...request },
        this.targetOrigin,
      );
    });
  }

  /**
   * Subscribe to events emitted by the host (e.g. payment status changes).
   */
  on<T = unknown>(eventType: string, handler: (payload: T) => void): () => void {
    let handlers = this.eventHandlers.get(eventType);
    if (!handlers) {
      handlers = new Set();
      this.eventHandlers.set(eventType, handlers);
    }
    handlers.add(handler);
    return () => {
      handlers?.delete(handler);
      if (handlers?.size === 0) this.eventHandlers.delete(eventType);
    };
  }

  /** Post a raw message to the host (advanced usage). */
  post(message: unknown): void {
    window.parent?.postMessage({ type: "kpay:bridge:raw", ...(message as object) }, this.targetOrigin);
  }

  /** Destroy the bridge and remove listeners. */
  destroy(): void {
    this.pending.forEach((call) => {
      clearTimeout(call.timer);
      call.reject(new Error("bridge destroyed"));
    });
    this.pending.clear();
    this.eventHandlers.clear();
    this.rawHandlers.clear();
    // Note: window.removeEventListener needs the same handler ref; kept simple here.
  }
}
