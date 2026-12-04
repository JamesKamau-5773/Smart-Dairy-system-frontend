import { subscriptionCopy as copy } from '../../i18n/subscription';

/** The farm code (the backend's M-Pesa account reference) and why it matters; nothing when there is none. */
export default function FarmCode({ code }) {
  if (!code) return null;
  return (
    <div className="mt-4">
      <p className="m-0 text-field-label text-ink-muted">{copy.pay.reference}</p>
      <p className="m-0 mt-1 text-body-strong text-ink">{code}</p>
      <p className="m-0 mt-1 text-meta text-ink-muted">{copy.pay.referenceHint}</p>
    </div>
  );
}
