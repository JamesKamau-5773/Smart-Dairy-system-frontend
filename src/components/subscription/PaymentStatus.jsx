import { subscriptionCopy as copy } from '../../i18n/subscription';
import { formatKES } from '../../lib/numberFormat';
import { PAYMENT_STATUS } from '../../lib/subscriptionPayment';
import { PAY_PHASE } from '../../hooks/useSubscriptionPayment';
import { SITE } from '../../site/config';
import AlertBanner from '../ui/AlertBanner';

// Each final status's banner (P4): its words, and the next step the farmer can take.
const RESULTS = {
  [PAYMENT_STATUS.PAID]: ({ paidUntil }) => ({
    type: 'success', title: copy.mpesa.status.paid, message: paidUntil ? copy.mpesa.status.paidUntil(paidUntil) : undefined,
  }),
  [PAYMENT_STATUS.FAILED]: ({ payment, onTryAgain }) => ({
    type: 'warning',
    title: copy.mpesa.status.failed,
    message: copy.mpesa.status.failedReasons[payment.result_code],
    action: { label: copy.mpesa.status.tryAgain, onClick: onTryAgain },
  }),
  [PAYMENT_STATUS.EXPIRED]: ({ onTryAgain }) => ({
    type: 'warning', message: copy.mpesa.status.expired, action: { label: copy.mpesa.status.tryAgain, onClick: onTryAgain },
  }),
  [PAYMENT_STATUS.AMOUNT_MISMATCH]: () => ({
    type: 'warning', message: `${copy.mpesa.status.mismatch} ${copy.mpesa.status.contactUs(SITE.phoneDisplay)}`,
  }),
};

/**
 * Where a started payment stands: waiting for the PIN, still waiting (with "Check again"), or its
 * result with the next step. Renders only; the flow is useSubscriptionPayment's.
 */
export default function PaymentStatus({ phase, payment, paidUntil, onCheckAgain, checking, onTryAgain }) {
  const { status: words } = copy.mpesa;
  const request = payment?.amount_kes != null
    ? <p className="m-0 mt-2 text-meta text-ink-muted">{words.request(formatKES(payment.amount_kes), payment.phone)}</p>
    : null;

  if (phase === PAY_PHASE.WAITING) {
    return (
      <div className="mt-4">
        <AlertBanner type="info" title={words.checkPhone} message={words.waiting} />
        {request}
      </div>
    );
  }
  if (phase === PAY_PHASE.STILL_WAITING) {
    return (
      <div className="mt-4">
        <AlertBanner
          type="warning"
          title={words.stillWaiting}
          message={words.stillWaitingHint}
          action={{ label: checking ? words.checking : words.checkAgain, onClick: onCheckAgain }}
        />
        {request}
      </div>
    );
  }
  const toBanner = RESULTS[payment?.status] ?? RESULTS[PAYMENT_STATUS.FAILED];
  return (
    <div className="mt-4">
      <AlertBanner {...toBanner({ payment: payment ?? {}, paidUntil, onTryAgain })} />
    </div>
  );
}
