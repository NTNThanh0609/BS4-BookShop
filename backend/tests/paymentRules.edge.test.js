
import test from "node:test";
import assert from "node:assert/strict";

import {
  canCreatePayment,
  canConfirmOnline,
  canCollectCOD,
  canSettleCOD,
  canRefund
} from "../src/services/paymentRules.js";

test("TC06 - Khong tao thanh toan khi don khong hop le", () => {
  assert.equal(canCreatePayment("CANCELLED"), false);
  assert.equal(canCreatePayment("CONFIRMED"), false);
  assert.equal(canCreatePayment(null), false);
});

test("TC07 - Khong xu ly lai ONLINE da thanh cong", () => {
  assert.equal(canConfirmOnline("SUCCESS"), false);
  assert.equal(canConfirmOnline("FAILED"), false);
  assert.equal(canConfirmOnline(null), false);
});

test("TC08 - Khong thu COD khi chua ban giao", () => {
  assert.equal(canCollectCOD("READY", "PENDING"), false);
  assert.equal(canCollectCOD("HANDED_OVER", "SUCCESS"), false);
  assert.equal(canCollectCOD("DELIVERED", "COLLECTED"), false);
});

test("TC09 - Khong doi soat khi so tien khong khop", () => {
  assert.equal(canSettleCOD("COLLECTED", 225000, 200000), false);
  assert.equal(canSettleCOD("COLLECTED", 225000, 225001), false);
  assert.equal(canSettleCOD("COLLECTED", 0, 0), false);
});

test("TC10 - Khong hoan tien giao dich khong du dieu kien", () => {
  assert.equal(canRefund("COD", "PENDING"), false);
  assert.equal(canRefund("COD", "SETTLED"), false);
  assert.equal(canRefund("ONLINE", "FAILED"), false);
  assert.equal(canRefund("ONLINE", "PENDING"), false);
});
