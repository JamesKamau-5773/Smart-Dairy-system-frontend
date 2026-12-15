// Paying the subscription by M-Pesa outside the app. Where the money goes (paybill, till or
// phone) is the backend's: GET /subscription/manual-payments, from the server's settings. No
// number, till or paybill is ever written here.

/** How the backend says to send the money (`instructions.method`). */
export const MANUAL_METHOD = Object.freeze({ PAYBILL: 'PAYBILL', TILL: 'TILL', SEND_MONEY: 'SEND_MONEY' });

/** A claim's status, as the backend sends it. */
export const CLAIM_STATUS = Object.freeze({ PENDING: 'PENDING', APPROVED: 'APPROVED', REJECTED: 'REJECTED' });

/**
 * The reference a payment for this farm is recorded against: the backend's farm code
 * (`subscription.farm_code`, e.g. "MS-0012", its M-Pesa account reference); null when it sent none.
 */
export const paymentReference = (user) => {
  const code = user?.subscription?.farm_code;
  return typeof code === 'string' && code ? code : null;
};

/** The claim still waiting for the platform admin, or null. */
export const pendingClaim = (claims) => (claims ?? []).find((claim) => claim?.status === CLAIM_STATUS.PENDING) ?? null;
