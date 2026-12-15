import { subscriptionCopy as copy } from '../../i18n/subscription';
import { formatKES } from '../../lib/numberFormat';
import { PAY_PLAN, PAY_PLANS } from '../../lib/subscriptionPayment';

// Read at render, so a language switch takes effect.
const PLAN_TEXT = {
  [PAY_PLAN.MONTHLY]: { label: () => copy.mpesa.monthly, price: (amount) => copy.mpesa.perMonth(amount) },
  [PAY_PLAN.YEARLY]: { label: () => copy.mpesa.yearly, price: (amount) => copy.mpesa.perYear(amount) },
};

/** The billing period, with the session's price for each; a plan with no price is left out. */
export default function PlanChoice({ name, prices, value, onChange, error }) {
  return (
    <fieldset>
      <legend className="mb-2 text-field-label text-ink-muted">{copy.mpesa.plan}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {PAY_PLANS.filter((option) => prices[option] !== null).map((option) => (
          <label key={option} className={`flex min-h-11 cursor-pointer flex-col justify-center rounded-md border px-4 py-3 transition-colors ${value === option ? 'border-brand bg-brand-50 text-brand-900' : 'border-ink/15 bg-card text-ink hover:border-brand/40'}`}>
            <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} className="sr-only" />
            <span className="text-body-strong">{PLAN_TEXT[option].label()}</span>
            <span className="text-meta">{PLAN_TEXT[option].price(formatKES(prices[option]))}</span>
          </label>
        ))}
      </div>
      {error && <p role="alert" className="mt-2 text-meta text-danger">{error}</p>}
    </fieldset>
  );
}
