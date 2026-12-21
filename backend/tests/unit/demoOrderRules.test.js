import test from "node:test";
import assert from "node:assert/strict";
import { validateDemoOrder } from "../../src/services/demoOrderRules.js";

test("DEMO01 - Tao don hop le", () => {
  const v = validateDemoOrder({ customerId: "1", subtotal: "140000", shippingFee: "15000" });
  assert.equal(v.ok, true);
  assert.equal(v.subtotal + v.shippingFee, 155000);
});
test("DEMO02 - Tu choi tien am", () => {
  assert.equal(validateDemoOrder({ customerId: 1, subtotal: -1, shippingFee: 0 }).ok, false);
});
test("DEMO03 - Tu choi so tien thap phan", () => {
  assert.equal(validateDemoOrder({ customerId: 1, subtotal: 1.5, shippingFee: 0 }).ok, false);
});
test("DEMO04 - Tu choi khach hang sai ID", () => {
  assert.equal(validateDemoOrder({ customerId: "abc", subtotal: 100000, shippingFee: 0 }).ok, false);
});
test("DEMO05 - Tu choi so tien vuot gioi han", () => {
  assert.equal(validateDemoOrder({ customerId: 1, subtotal: 1000000001, shippingFee: 0 }).ok, false);
});
