
import test from "node:test";
import assert from "node:assert/strict";

import {
  canCreatePayment,
  canConfirmOnline,
  canCollectCOD,
  canSettleCOD,
  canRefund
} from "../src/services/paymentRules.js";

test("Chi tao thanh toan khi don NEW", () => {
  assert.equal(canCreatePayment("NEW"), true);
  assert.equal(canCreatePayment("CONFIRMED"), false);
});

test("Chi xu ly ONLINE khi PENDING", () => {
  assert.equal(canConfirmOnline("PENDING"), true);
  assert.equal(canConfirmOnline("SUCCESS"), false);
  assert.equal(canConfirmOnline("FAILED"), false);
});

test("Chi thu COD khi da ban giao", () => {
  assert.equal(canCollectCOD("HANDED_OVER", "PENDING"), true);
  assert.equal(canCollectCOD("READY", "PENDING"), false);
  assert.equal(canCollectCOD("HANDED_OVER", "COLLECTED"), false);
});

test("Doi soat COD phai du so tien", () => {
  assert.equal(canSettleCOD("COLLECTED", 225000, 225000), true);
  assert.equal(canSettleCOD("COLLECTED", 225000, 200000), false);
  assert.equal(canSettleCOD("PENDING", 225000, 225000), false);
});

test("Chi hoan tien ONLINE thanh cong", () => {
  assert.equal(canRefund("ONLINE", "SUCCESS"), true);
  assert.equal(canRefund("ONLINE", "FAILED"), false);
  assert.equal(canRefund("COD", "SETTLED"), false);
});

