
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const API = "http://127.0.0.1:5000/api";

// Ham goi API va nhan ket qua JSON
async function callApi(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    signal: AbortSignal.timeout(5000),
    ...options
  });

  const data = await response.json();

  return {
    status: response.status,
    data
  };
}

// Ham tao yeu cau POST dang JSON
function postJson(body) {
  return {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  };
}

// IT01: Kiem tra Backend
test("IT01 - Backend hoat dong", async () => {
  const result = await callApi("/health");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.equal(result.data.module, "PAYMENT");
});

// IT02: Kiem tra PostgreSQL
test("IT02 - Ket noi PostgreSQL", async () => {
  const result = await callApi("/db-check");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.equal(result.data.database, "bs4_bookshop");
});

// IT03: Kiem tra API don hang
test("IT03 - Lay danh sach don hang", async () => {
  const result = await callApi("/orders");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.ok(Array.isArray(result.data.orders));
});

// IT04: ONLINE thieu requestCode
test("IT04 - Tu choi ONLINE thieu requestCode", async () => {
  const result = await callApi(
    "/orders/2/online-payments",
    postJson({})
  );

  assert.equal(result.status, 400);
  assert.equal(result.data.success, false);
});

// IT05: Tao van don thieu du lieu
test("IT05 - Tu choi tao van don thieu du lieu", async () => {
  const result = await callApi(
    "/shipments",
    postJson({})
  );

  assert.equal(result.status, 400);
  assert.equal(result.data.success, false);
});

// IT06: Hoan tien thieu ly do
test("IT06 - Tu choi hoan tien thieu ly do", async () => {
  const result = await callApi(
    "/payments/2/refunds",
    postJson({})
  );

  assert.equal(result.status, 400);
  assert.equal(result.data.success, false);
});

// IT07: ONLINE ket qua khong hop le
test("IT07 - Tu choi ket qua ONLINE khong hop le", async () => {
  const result = await callApi(
    "/demo/online-payments/2/result",
    postJson({})
  );

  assert.equal(result.status, 400);
  assert.equal(result.data.success, false);
});

// IT08: Doi soat COD thieu ma tham chieu
test("IT08 - Tu choi doi soat thieu ma tham chieu", async () => {
  const result = await callApi(
    "/cod-settlements/1/settle",
    postJson({})
  );

  assert.equal(result.status, 400);
  assert.equal(result.data.success, false);
});

// IT09: Ma van don khong hop le
test("IT09 - Tu choi ma van don khong hop le", async () => {
  const result = await callApi(
    "/shipments/invalid/collect-cod",
    postJson({})
  );

  assert.equal(result.status, 400);
  assert.equal(result.data.success, false);
});

test("IT10 - Tu choi huy don da CONFIRMED", async () => {
  const result = await callApi("/orders/1/cancel", {
    method: "PATCH"
  });

  assert.equal(result.status, 409);
  assert.equal(result.data.success, false);
});

test("IT11 - Tu choi huy don co ID khong hop le", async () => {
  const result = await callApi("/orders/abc/cancel", {
    method: "PATCH"
  });

  assert.equal(result.status, 400);
  assert.equal(result.data.success, false);
});

test("IT12 - Chong huy trung don da CANCELLED", async () => {
  const result = await callApi("/orders/4/cancel", {
    method: "PATCH"
  });

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.equal(result.data.reused, true);
  assert.equal(result.data.order.order_status, "CANCELLED");
});

test("IT13 - Tu choi thanh toan COD cho don da huy", async () => {
  const result = await callApi(
    "/orders/4/payments",
    postJson({
      method: "COD",
      requestCode: `TEST-COD-CANCEL-${randomUUID()}`
    })
  );

  assert.equal(result.status, 409);
  assert.equal(result.data.success, false);
  assert.equal(
    result.data.message,
    "Trang thai don hang khong cho phep thanh toan"
  );
});

test("IT14 - Tu choi thanh toan ONLINE cho don da huy", async () => {
  const result = await callApi(
    "/orders/4/online-payments",
    postJson({
     requestCode: `TEST-ONLINE-CANCEL-${randomUUID()}`
    })
  );

  assert.equal(result.status, 409);
  assert.equal(result.data.success, false);
  assert.equal(
    result.data.message,
    "Don hang khong o trang thai NEW"
  );
});
