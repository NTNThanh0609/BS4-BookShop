// Isolated validation rules for demonstration-only order creation.
function isUnsignedInteger(value) {
  if (typeof value === "number") return Number.isSafeInteger(value) && value >= 0;
  return typeof value === "string" && /^(0|[1-9][0-9]*)$/.test(value);
}

export function validateDemoOrder(body) {
  if (!body || typeof body !== "object") return { ok: false, message: "Thiếu dữ liệu đơn hàng" };
  const { customerId, subtotal, shippingFee } = body;
  if (![customerId, subtotal, shippingFee].every(isUnsignedInteger)) {
    return { ok: false, message: "Mã khách, tiền hàng và phí giao phải là số nguyên không âm" };
  }
  const customer = Number(customerId), sub = Number(subtotal), fee = Number(shippingFee);
  if (!Number.isSafeInteger(customer) || customer < 1 || customer > 1000000000000) {
    return { ok: false, message: "Mã khách hàng không hợp lệ" };
  }
  if (!Number.isSafeInteger(sub) || sub < 1 || sub > 1000000000) {
    return { ok: false, message: "Tiền hàng phải từ 1 đến 1.000.000.000 VND" };
  }
  if (!Number.isSafeInteger(fee) || fee < 0 || fee > 100000000) {
    return { ok: false, message: "Phí giao hàng phải từ 0 đến 100.000.000 VND" };
  }
  return { ok: true, customerId: customer, subtotal: sub, shippingFee: fee };
}
