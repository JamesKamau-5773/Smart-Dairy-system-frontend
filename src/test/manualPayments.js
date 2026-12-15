// The subscription page reads GET /subscription/manual-payments before it shows a way to pay.
// Tests of the in-app prompt start with that read already answered: the prompt is set up.
export const PROMPT_READY = Object.freeze({ instructions: null, promptAvailable: true, claims: [] });

/** Seeds `client` with the read for `user`'s farm (useManualPayments' query). */
export const seedManualPayments = (client, user, data = PROMPT_READY) => {
  client.setQueryData(['subscription-manual-payments', user?.tenant_id ?? null], data);
};
