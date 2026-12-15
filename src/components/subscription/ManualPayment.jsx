import { subscriptionCopy as copy } from '../../i18n/subscription';
import { formatDate } from '../../lib/dateFormat';
import { CLAIM_STATUS, MANUAL_METHOD } from '../../lib/manualPayment';
import { formatKES } from '../../lib/numberFormat';
import AlertBanner from '../ui/AlertBanner';
import FarmCode from './FarmCode';
import ManualPaymentForm from './ManualPaymentForm';

const METHOD_LABEL = {
  [MANUAL_METHOD.PAYBILL]: () => copy.manual.paybill,
  [MANUAL_METHOD.TILL]: () => copy.manual.till,
  [MANUAL_METHOD.SEND_MONEY]: () => copy.manual.sendMoney,
};

const STATUS_TONE = {
  [CLAIM_STATUS.PENDING]: 'text-ink-muted',
  [CLAIM_STATUS.APPROVED]: 'text-success',
  [CLAIM_STATUS.REJECTED]: 'text-danger',
};

/** Where to send the money, exactly as the backend set it; nothing invented when it set nothing. */
function Instructions({ instructions, farmCode }) {
  if (!instructions) {
    return (
      <>
        <p className="mt-3 text-body text-ink">{copy.pay.instructionsPending}</p>
        <FarmCode code={farmCode} />
      </>
    );
  }
  const rows = [
    { id: 'number', label: METHOD_LABEL[instructions.method]?.() ?? copy.manual.sendMoney, value: instructions.number },
    { id: 'account', label: copy.manual.accountNumber, value: instructions.account_number },
    { id: 'payee', label: copy.manual.payee, value: instructions.name },
  ].filter((row) => row.value);
  return (
    <>
      <p className="mt-3 text-body text-ink">{copy.manual.steps}</p>
      <dl className="mt-3 divide-y divide-ink/10">
        {rows.map((row) => (
          <div key={row.id} className="grid gap-1 py-2 sm:grid-cols-[14rem_1fr] sm:gap-4">
            <dt className="text-field-label text-ink-muted">{row.label}</dt>
            <dd className="m-0 text-body-strong text-ink">{row.value}</dd>
          </div>
        ))}
      </dl>
      {/* With a paybill the farm code is already the account number. */}
      {instructions.method !== MANUAL_METHOD.PAYBILL && <FarmCode code={farmCode} />}
    </>
  );
}

function History({ claims }) {
  if (claims.length === 0) return null;
  return (
    <div className="mt-6 border-t border-ink/10 pt-4">
      <h3 className="m-0 text-body-strong text-ink">{copy.manual.historyTitle}</h3>
      <ul className="m-0 mt-2 list-none divide-y divide-ink/10 p-0">
        {claims.map((claim) => (
          <li key={claim.id} className="py-2">
            <p className="m-0 text-body text-ink">{copy.manual.entry(formatKES(claim.amount_kes), claim.mpesa_code, formatDate(claim.paid_on))}</p>
            <p className={`m-0 text-meta ${STATUS_TONE[claim.status] ?? 'text-ink-muted'}`}>{copy.manual.statuses[claim.status] ?? claim.status}</p>
            {claim.reject_reason && <p className="m-0 text-meta text-ink-muted">{copy.manual.rejectedBecause(claim.reject_reason)}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Paying by M-Pesa outside the app (useManualPayments): where to send the money, then the M-Pesa
 * code, then the backend's answer. While a code waits for confirmation no second one is asked for.
 */
export default function ManualPayment({ manual, farmCode, prices, defaultPlan, online }) {
  if (manual.loading) return <p role="status" className="mt-3 text-body text-ink-muted">{copy.manual.loading}</p>;
  if (manual.readFailed) return <AlertBanner type="danger" compact message={copy.manual.readFailed} className="mt-3" />;
  const waiting = manual.pendingClaim;
  return (
    <>
      <Instructions instructions={manual.instructions} farmCode={farmCode} />
      {waiting && (
        <div role="status" className="mt-5 rounded-md border border-ink/10 bg-surface p-4">
          <p className="m-0 text-body-strong text-ink">{copy.manual.waitingTitle}</p>
          <p className="m-0 mt-1 text-body text-ink-muted">{copy.manual.waiting(formatKES(waiting.amount_kes), waiting.mpesa_code)}</p>
        </div>
      )}
      {!waiting && manual.instructions && (
        <ManualPaymentForm
          prices={prices}
          defaultPlan={defaultPlan}
          onSubmit={manual.submit}
          busy={manual.busy}
          online={online}
          fieldErrors={manual.fieldErrors}
          errorMessage={manual.errorMessage}
        />
      )}
      <History claims={manual.claims} />
    </>
  );
}
