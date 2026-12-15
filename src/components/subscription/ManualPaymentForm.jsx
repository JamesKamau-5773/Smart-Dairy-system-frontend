import { useState } from 'react';
import { subscriptionCopy as copy } from '../../i18n/subscription';
import { farmToday } from '../../lib/localDate';
import AlertBanner from '../ui/AlertBanner';
import PlanChoice from './PlanChoice';

/** One labelled input with its hint and the server's error for it. */
function Field({ id, label, hint, error, ...input }) {
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-field-label text-ink-muted">{label}</label>
      <input id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={described} className="input-machined w-full text-control" {...input} />
      {hint && <p id={`${id}-hint`} className="mt-1 text-meta text-ink-muted">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-meta text-danger">{error}</p>}
    </div>
  );
}

/**
 * "I have paid": the plan, the amount sent (the plan's price to start with), the M-Pesa code and
 * the day it was sent. It holds only what is typed; checking it is the backend's (`onSubmit`).
 */
export default function ManualPaymentForm({ prices, defaultPlan, onSubmit, busy, online, fieldErrors = {}, errorMessage }) {
  const [plan, setPlan] = useState(defaultPlan);
  const [amount, setAmount] = useState(prices[defaultPlan] === null ? '' : String(prices[defaultPlan]));
  const [code, setCode] = useState('');
  const [paidOn, setPaidOn] = useState('');
  const canSubmit = online && !busy && code.trim() !== '' && amount.trim() !== '';

  const choosePlan = (next) => {
    setPlan(next);
    if (prices[next] !== null) setAmount(String(prices[next]));
  };

  const submit = (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    const body = { plan, mpesa_code: code.trim(), amount_kes: amount.trim() };
    if (paidOn) body.paid_on = paidOn;
    onSubmit(body);
  };

  return (
    <form onSubmit={submit} noValidate className="mt-4 space-y-5" aria-labelledby="manual-pay-form">
      <h3 id="manual-pay-form" className="m-0 text-body-strong text-ink">{copy.manual.formTitle}</h3>
      {errorMessage && <AlertBanner type="danger" message={errorMessage} />}
      <PlanChoice name="manual-plan" prices={prices} value={plan} onChange={choosePlan} error={fieldErrors.plan} />
      <Field id="manual-amount" label={copy.manual.amount} type="text" inputMode="numeric" value={amount}
        onChange={(event) => setAmount(event.target.value)} error={fieldErrors.amount_kes} />
      <Field id="manual-code" label={copy.manual.code} type="text" autoCapitalize="characters" autoComplete="off"
        spellCheck="false" maxLength={20} placeholder={copy.manual.codePlaceholder} hint={copy.manual.codeHint}
        value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} error={fieldErrors.mpesa_code} />
      <Field id="manual-paid-on" label={copy.manual.paidOn} type="date" max={farmToday() ?? undefined}
        hint={copy.manual.paidOnHint} value={paidOn} onChange={(event) => setPaidOn(event.target.value)}
        error={fieldErrors.paid_on} />
      <div>
        <button type="submit" disabled={!canSubmit} aria-busy={busy || undefined} className="btn-command w-full justify-center sm:w-auto">
          {busy ? copy.manual.submitting : copy.manual.submit}
        </button>
        {!online && <p role="status" className="mt-2 text-meta text-ink-muted">{copy.manual.needsConnection}</p>}
      </div>
    </form>
  );
}
