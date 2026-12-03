// How a farm pays for its subscription until the app takes payments itself. One place for the
// manual instructions and the reference a payment is recorded against.
// TODO(Phase 4): automatic M-Pesa payments replace the manual instructions.

export const MANUAL_PAYMENT = Object.freeze({
  // TODO(Mau): M-Pesa instructions, in English and Kiswahili. Never put a number, till or
  // paybill here until it is confirmed. While null, the page says the details are coming.
  instructions: Object.freeze({ en: null, sw: null }),
});

/**
 * The reference a payment for this farm is recorded against: the backend's farm code
 * (`subscription.farm_code`, e.g. "MS-0012", its M-Pesa account reference); null when it sent none.
 */
export const paymentReference = (user) => {
  const code = user?.subscription?.farm_code;
  return typeof code === 'string' && code ? code : null;
};

/** The manual payment instructions in `locale`, or null while none are set. */
export const paymentInstructions = (locale) => MANUAL_PAYMENT.instructions[locale] ?? null;
