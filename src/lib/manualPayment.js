// How a farm pays for its subscription until the app takes payments itself. One place for the
// manual instructions and the reference a payment is recorded against.
// TODO(Phase 4): automatic M-Pesa payments replace this; the farm code replaces the tenant id.

export const MANUAL_PAYMENT = Object.freeze({
  // TODO(Mau): M-Pesa instructions, in English and Kiswahili. Never put a number, till or
  // paybill here until it is confirmed. While null, the page says the details are coming.
  instructions: Object.freeze({ en: null, sw: null }),
});

/** The reference a payment for this farm is recorded against: the session's public tenant id. */
export const paymentReference = (user) => (typeof user?.tenant_id === 'string' && user.tenant_id ? user.tenant_id : null);

/** The manual payment instructions in `locale`, or null while none are set. */
export const paymentInstructions = (locale) => MANUAL_PAYMENT.instructions[locale] ?? null;
