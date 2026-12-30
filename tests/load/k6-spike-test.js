import http from "k6/http";
import { check, sleep } from "k6";
import { Counter, Rate } from "k6/metrics";

const errors = new Rate("errors");
const reqCounter = new Counter("http_reqs");

// Stress-testing 5,000 TPS checkout spikes (sustained ramp)
export const options = {
  stages: [
    { duration: "30s", target: 500 },
    { duration: "1m", target: 2000 },
    { duration: "1m", target: 5000 },
    { duration: "1m", target: 5000 },
    { duration: "30s", target: 0 },
  ],
  thresholds: {
    errors: ["rate < 0.05"], // <5% error rate
    http_req_duration: ["p(95) < 500"], // p95 under 500ms
  },
};

const BASE_URL = __ENV.API_BASE_URL || "http://localhost:8080";

export default function () {
  reqCounter.add(1);

  // Initiate a checkout (STK push)
  const payload = JSON.stringify({
    rail: "mpesa",
    direction: "collection",
    amount: "1000",
    currency: "KES",
    phoneNumber: "254700000000",
    accountReference: "KPAY",
    transactionDesc: "Load",
    idempotencyKey: `k6_${__VU}_${__ITER}`,
  });

  const params = {
    headers: { "Content-Type": "application/json", "Idempotency-Key": `k6_${__VU}_${__ITER}` },
  };

  const res = http.post(`${BASE_URL}/v1/checkout/initiate`, payload, params);

  const ok = check(res, {
    "checkout initiated": (r) => r.status === 201,
    "has paymentId": (r) => {
      try { return JSON.parse(r.body).paymentId !== undefined; } catch { return false; }
    },
  });

  errors.add(!ok);

  sleep(0.1);
}
