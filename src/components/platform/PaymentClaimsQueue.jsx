import { useState } from 'react';
import { adminCopy } from '../../i18n/admin';
import { usePaymentClaims } from '../../hooks/usePaymentClaims';
import { formatDate } from '../../lib/dateFormat';
import { CLAIM_STATUS } from '../../lib/manualPayment';
import { formatKES } from '../../lib/numberFormat';
import AlertBanner from '../ui/AlertBanner';

const { paymentClaims: copy } = adminCopy;
const FILTERS = [CLAIM_STATUS.PENDING, CLAIM_STATUS.APPROVED, CLAIM_STATUS.REJECTED];

/** One farm's M-Pesa code: the facts to check it against the statement, and the decision. */
function Claim({ claim, busy, onApprove, onReject, reasonError }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const short = claim.amount_kes < claim.quoted_amount_kes;
  const facts = [
    { id: 'code', label: copy.code, value: claim.mpesa_code },
    { id: 'amount', label: copy.amount, value: formatKES(claim.amount_kes) },
    { id: 'owed', label: copy.owed, value: formatKES(claim.quoted_amount_kes), flag: short },
    { id: 'plan', label: copy.plan, value: copy.plans[claim.plan] ?? claim.plan },
    { id: 'paidOn', label: copy.paidOn, value: formatDate(claim.paid_on) },
  ];
  const reasonId = `reject-reason-${claim.id}`;

  return (
    <li className="py-4">
      <p className="m-0 text-body-strong text-ink">{claim.farm?.name} <span className="text-meta text-ink-muted">{claim.farm?.farm_code}</span></p>
      <dl className="m-0 mt-2 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
        {facts.map((fact) => (
          <div key={fact.id}>
            <dt className="text-meta text-ink-muted">{fact.label}</dt>
            <dd className={`m-0 text-body ${fact.flag ? 'text-danger' : 'text-ink'}`}>{fact.value}</dd>
          </div>
        ))}
      </dl>
      {claim.reject_reason && <p className="m-0 mt-2 text-meta text-ink-muted">{copy.rejectedBecause(claim.reject_reason)}</p>}
      {claim.status === CLAIM_STATUS.PENDING && !rejecting && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-command" disabled={busy} aria-busy={busy || undefined} onClick={() => onApprove(claim.id)}>
            {busy ? copy.working : copy.approve}
          </button>
          <button type="button" className="btn-secondary" disabled={busy} onClick={() => setRejecting(true)}>{copy.reject}</button>
        </div>
      )}
      {claim.status === CLAIM_STATUS.PENDING && rejecting && (
        <form className="mt-3 space-y-2" onSubmit={(event) => { event.preventDefault(); onReject({ claimId: claim.id, reason: reason.trim() }); }}>
          <label htmlFor={reasonId} className="block text-field-label text-ink-muted">{copy.rejectReason}</label>
          <input id={reasonId} className="input-machined w-full text-control" value={reason} onChange={(event) => setReason(event.target.value)}
            aria-invalid={reasonError ? 'true' : undefined} />
          {reasonError && <p role="alert" className="m-0 text-meta text-danger">{reasonError}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-command" disabled={busy || !reason.trim()}>{busy ? copy.working : copy.rejectSubmit}</button>
            <button type="button" className="btn-secondary" onClick={() => setRejecting(false)}>{copy.cancel}</button>
          </div>
        </form>
      )}
    </li>
  );
}

/**
 * The platform admin's list of M-Pesa codes that farms entered after paying outside the app.
 * Display only: confirming or rejecting is the backend's, which re-reads the list after each.
 */
export default function PaymentClaimsQueue() {
  const [status, setStatus] = useState(CLAIM_STATUS.PENDING);
  const claims = usePaymentClaims(status);

  return (
    <section aria-labelledby="payment-claims-title" className="card-machined p-6 sm:p-8">
      <h2 id="payment-claims-title" className="m-0 text-section-title text-ink-900">{copy.title}</h2>
      <p className="mt-2 text-body text-ink-muted">{copy.intro}</p>
      <div role="group" aria-label={copy.title} className="mt-4 flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <button key={option} type="button" aria-pressed={status === option} onClick={() => setStatus(option)}
            className={`rounded-md border px-3 py-1.5 text-body ${status === option ? 'border-brand bg-brand-50 text-brand-900' : 'border-ink/15 text-ink'}`}>
            {copy.filters[option]}
          </button>
        ))}
      </div>
      {claims.errorMessage && <AlertBanner type="danger" compact message={claims.errorMessage} className="mt-4" />}
      {claims.loading && <p role="status" className="mt-4 text-body text-ink-muted">{copy.loading}</p>}
      {claims.loadFailed && <AlertBanner type="danger" compact message={copy.loadFailed} className="mt-4" />}
      {!claims.loading && !claims.loadFailed && claims.claims.length === 0 && <p className="mt-4 text-body text-ink-muted">{copy.empty}</p>}
      <ul className="m-0 mt-2 list-none divide-y divide-ink/10 p-0">
        {claims.claims.map((claim) => (
          <Claim key={claim.id} claim={claim} busy={claims.busyId === claim.id} onApprove={claims.approve}
            onReject={claims.reject} reasonError={claims.busyId === null ? claims.rejectReasonError : null} />
        ))}
      </ul>
    </section>
  );
}
