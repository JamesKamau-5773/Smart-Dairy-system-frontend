import { useState } from 'react';
import { subscriptionCopy as copy } from '../../i18n/subscription';
import { formatKES } from '../../lib/numberFormat';
import { PAY_PLAN, PAY_PLANS } from '../../lib/subscriptionPayment';
import AlertBanner from '../ui/AlertBanner';

// Read at render, so a language switch takes effect.
const PLAN_TEXT = {
  [PAY_PLAN.MONTHLY]: { label: () => copy.mpesa.monthly, price: (amount) => copy.mpesa.perMonth(amount) },
  [PAY_PLAN.YEARLY]: { label: () => copy.mpesa.yearly, price: (amount) => copy.mpesa.perYear(amount) },
};

/**
 * The M-Pesa pay form: plan (with the session's prices), the phone to prompt, and Pay. It holds
 * only what is typed; the payment itself is the caller's (`onPay`). The number stays in this form.
 */
export default function PayForm({ prices, defaultPlan, defaultPhone, onPay, busy, online, fieldErrors = {}, errorMessage }) {
  const [plan, setPlan] = useState(defaultPlan);
  const [phone, setPhone] = useState(defaultPhone);
  const amount = prices[plan];
  const canSubmit = online && !busy && amount !== null;

  const submit = (event) => {
    event.preventDefault();
    if (canSubmit) onPay({ plan, phone });
  };

  return (
    <form onSubmit={submit} noValidate className="mt-4 space-y-5">
      {errorMessage && <AlertBanner type="danger" message={errorMessage} />}
      <fieldset>
        <legend className="mb-2 text-field-label text-ink-muted">{copy.mpesa.plan}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {PAY_PLANS.filter((option) => prices[option] !== null).map((option) => (
            <label key={option} className={`flex min-h-11 cursor-pointer flex-col justify-center rounded-md border px-4 py-3 transition-colors ${plan === option ? 'border-brand bg-brand-50 text-brand-900' : 'border-ink/15 bg-card text-ink hover:border-brand/40'}`}>
              <input type="radio" name="pay-plan" value={option} checked={plan === option} onChange={() => setPlan(option)} className="sr-only" />
              <span className="text-body-strong">{PLAN_TEXT[option].label()}</span>
              <span className="text-meta">{PLAN_TEXT[option].price(formatKES(prices[option]))}</span>
            </label>
          ))}
        </div>
        {fieldErrors.plan && <p role="alert" className="mt-2 text-meta text-danger">{fieldErrors.plan}</p>}
      </fieldset>
      <div>
        <label htmlFor="pay-phone" className="mb-1.5 block text-field-label text-ink-muted">{copy.mpesa.phone}</label>
        <input
          id="pay-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder={copy.mpesa.phonePlaceholder}
          aria-invalid={fieldErrors.phone ? 'true' : undefined}
          aria-describedby={`pay-phone-hint${fieldErrors.phone ? ' pay-phone-error' : ''}`}
          className="input-machined w-full text-control"
        />
        <p id="pay-phone-hint" className="mt-1 text-meta text-ink-muted">{copy.mpesa.phoneHint}</p>
        {fieldErrors.phone && <p id="pay-phone-error" role="alert" className="mt-1 text-meta text-danger">{fieldErrors.phone}</p>}
      </div>
      <div>
        <button type="submit" disabled={!canSubmit} aria-busy={busy || undefined} className="btn-command w-full justify-center sm:w-auto">
          {busy ? copy.mpesa.paying : copy.mpesa.pay(formatKES(amount))}
        </button>
        {!online && <p role="status" className="mt-2 text-meta text-ink-muted">{copy.mpesa.needsConnection}</p>}
      </div>
    </form>
  );
}
