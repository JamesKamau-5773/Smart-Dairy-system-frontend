import { subscriptionCopy as copy } from '../../i18n/subscription';
import FarmCode from './FarmCode';

/** The manual "How to pay" fallback: the configured instructions (lib/manualPayment) and the farm code. */
export default function ManualPayment({ instructions, farmCode }) {
  return (
    <>
      <p className="mt-3 whitespace-pre-line text-body text-ink">{instructions ?? copy.pay.instructionsPending}</p>
      <FarmCode code={farmCode} />
      <p className="mt-4 text-meta text-ink-muted">{copy.pay.recordedByHand}</p>
    </>
  );
}
