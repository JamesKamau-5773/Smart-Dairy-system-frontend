import { useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { subscriptionCopy as copy } from '../../i18n/subscription';
import { formatDate } from '../../lib/dateFormat';
import { farmCalendarDate } from '../../lib/localDate';
import { formatCount, formatKES } from '../../lib/numberFormat';
import { paymentReference } from '../../lib/manualPayment';
import AlertBanner from '../../components/ui/AlertBanner';
import PayForm from '../../components/subscription/PayForm';
import PaymentStatus from '../../components/subscription/PaymentStatus';
import ManualPayment from '../../components/subscription/ManualPayment';
import FarmCode from '../../components/subscription/FarmCode';
import { PAY_PHASE, useSubscriptionPayment } from '../../hooks/useSubscriptionPayment';
import { useManualPayments } from '../../hooks/useManualPayments';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { canPayForFarm } from '../../lib/subscription';
import { defaultPayPlan, planPrices, prefillPayerPhone } from '../../lib/subscriptionPayment';

// A backend instant shown as the farm day it falls on; null when the backend sent none.
const farmDay = (instant) => formatDate(farmCalendarDate(instant), null);
// A value formatted only when the backend sent one, so a missing field is a missing row.
const shown = (value, format) => (value === null || value === undefined ? null : format(value));

/** The plan rows for the session's subscription, as the backend sent it; rows without a value are left out. */
function planRows(subscription) {
  const { plan } = copy;
  const founding = subscription.is_founding === true
    ? (subscription.price_lock_until ? plan.foundingUntil(farmDay(subscription.price_lock_until)) : plan.foundingFromFirstPayment)
    : null;
  return [
    { id: 'status', label: plan.status, value: shown(subscription.status, (code) => copy.statuses[code] ?? code) },
    { id: 'tier', label: plan.tier, value: shown(subscription.tier, (code) => copy.tiers[code] ?? code) },
    { id: 'animals', label: plan.animalsCounted, value: shown(subscription.active_cows, formatCount), hint: plan.animalsCountedHint },
    { id: 'period', label: plan.periodEnds, value: farmDay(subscription.period_ends_at) },
    { id: 'grace', label: plan.graceEnds, value: farmDay(subscription.grace_ends_at) },
    { id: 'readOnly', label: plan.readOnlySince, value: farmDay(subscription.read_only_since) },
    { id: 'monthly', label: plan.monthly, value: shown(subscription.monthly_price_kes, formatKES) },
    { id: 'yearly', label: plan.yearly, value: shown(subscription.yearly_price_kes, formatKES) },
    { id: 'credit', label: plan.credit, value: shown(subscription.credit_balance_kes, formatKES) },
    { id: 'founding', label: plan.founding, value: founding },
  ].filter((row) => row.value !== null);
}

/**
 * The farm's subscription and how to pay (/settings/subscription, `subscription.pay`; the route
 * checks it). Display only: every value is the session's `subscription` as the backend sent it,
 * read again from /me when the page opens. Whoever may pay pays by the in-app M-Pesa prompt
 * (useSubscriptionPayment) when the backend says it is set up, and otherwise by M-Pesa outside the
 * app, entering the code for the platform admin to confirm (useManualPayments). Anyone else sees
 * the farm code and that the owner pays.
 */
export default function SubscriptionSettings() {
  const { currentUser, refreshUser } = useAuth();
  const refresh = useRef(refreshUser);
  useEffect(() => {
    // The session already on screen stays if this read fails; the app's own handling covers 401.
    refresh.current().catch(() => {});
  }, []);

  const subscription = currentUser?.subscription;
  const reference = paymentReference(currentUser);
  const online = useOnlineStatus();
  const canPay = Boolean(subscription?.status) && canPayForFarm(currentUser);
  const payment = useSubscriptionPayment();
  const manual = useManualPayments({ enabled: canPay });
  // The prompt when the backend says it is set up (or could not say), until a tap answers
  // MPESA_NOT_CONFIGURED; otherwise paying outside the app.
  const payByPrompt = canPay && manual.promptAvailable !== false && !manual.loading && !payment.notConfigured;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-12 pt-6 sm:px-6">
      <header className="border-b border-ink/10 pb-4">
        <h1 className="m-0 text-page-title text-ink">{copy.title}</h1>
        <p className="mt-2 text-body text-ink-muted">{copy.subtitle}</p>
      </header>

      {!subscription?.status && <AlertBanner type="info" message={copy.nothingYet} />}

      {subscription?.status && (
        <section aria-labelledby="subscription-plan" className="rounded-card border border-ink/10 bg-card p-5">
          <h2 id="subscription-plan" className="m-0 text-section-title text-ink">{copy.plan.title}</h2>
          <dl className="mt-4 divide-y divide-ink/10">
            {planRows(subscription).map((row) => (
              <div key={row.id} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
                <dt className="text-field-label text-ink-muted">{row.label}</dt>
                <dd className="m-0 text-body text-ink">
                  {row.value}
                  {row.hint && <span className="mt-0.5 block text-meta text-ink-muted">{row.hint}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section aria-labelledby="subscription-pay" className="rounded-card border border-ink/10 bg-card p-5">
        <h2 id="subscription-pay" className="m-0 text-section-title text-ink">{canPay ? copy.mpesa.title : copy.pay.title}</h2>
        {payByPrompt ? (
          <>
            {payment.phase === PAY_PHASE.FORM ? (
              <PayForm
                prices={planPrices(subscription)}
                defaultPlan={defaultPayPlan(subscription)}
                defaultPhone={prefillPayerPhone(currentUser)}
                onPay={payment.pay}
                busy={payment.busy}
                online={online}
                fieldErrors={payment.fieldErrors}
                errorMessage={payment.errorMessage}
              />
            ) : (
              <PaymentStatus
                phase={payment.phase}
                payment={payment.payment}
                paidUntil={payment.sessionUpdated ? farmDay(subscription.period_ends_at) : null}
                onCheckAgain={payment.checkAgain}
                checking={payment.checking}
                onTryAgain={payment.tryAgain}
              />
            )}
            <FarmCode code={reference} />
          </>
        ) : canPay ? (
          <ManualPayment
            manual={manual}
            farmCode={reference}
            prices={planPrices(subscription)}
            defaultPlan={defaultPayPlan(subscription)}
            online={online}
          />
        ) : (
          <>
            <p className="mt-3 text-body text-ink">{copy.pay.ownerPays}</p>
            <FarmCode code={reference} />
          </>
        )}
      </section>
    </div>
  );
}
