// Configure this with the secure server endpoint that verifies NetShop payments.
// This endpoint must verify the transaction with NetShop and return JSON:
// { paid: true, transactionId: "..." }
window.NETSHOP_CONFIG = {
  verifyUrl: "/api/verify-payment",
  pollIntervalMs: 3000,
  maxPollAttempts: 120
};
