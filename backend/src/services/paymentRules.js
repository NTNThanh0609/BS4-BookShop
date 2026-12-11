
export function canCreatePayment(orderStatus) {
  return orderStatus === "NEW";
}

export function canConfirmOnline(paymentStatus) {
  return paymentStatus === "PENDING";
}

export function canCollectCOD(shippingStatus, paymentStatus) {
  return (
    shippingStatus === "HANDED_OVER" &&
    paymentStatus === "PENDING"
  );
}

export function canSettleCOD(
  paymentStatus,
  collectedAmount,
  remittedAmount
) {
  return (
    paymentStatus === "COLLECTED" &&
    Number(collectedAmount) > 0 &&
    Number(remittedAmount) === Number(collectedAmount)
  );
}

export function canRefund(paymentMethod, paymentStatus) {
  return (
    paymentMethod === "ONLINE" &&
    paymentStatus === "SUCCESS"
  );
}
