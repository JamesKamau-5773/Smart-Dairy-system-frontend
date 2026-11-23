import { useId, useState } from 'react';
import SubmitButton from '../SubmitButton';
import { useCopyToClipboard } from '../../../hooks/useCopyToClipboard';
import { downloadBlob } from '../../../lib/download';
import { recoveryCodesText } from '../../../lib/mfaCodes';
import { authCopy } from '../../../i18n/auth';

const { mfa: copy } = authCopy;

/**
 * The 10 recovery codes, shown once after enrolment: copy, download as text, and a required
 * "I've saved them" box before the admin can continue. The codes live only in this screen's state.
 */
export default function RecoveryCodesPanel({ codes, onContinue, pending = false }) {
  const [saved, setSaved] = useState(false);
  const [copied, copyCodes] = useCopyToClipboard();
  const checkboxId = useId();

  const download = () => downloadBlob(new Blob([recoveryCodesText(codes)], { type: 'text/plain;charset=utf-8' }), copy.codesFileName);

  return (
    <div className="space-y-5">
      <ol aria-label={copy.recoveryListLabel} className="grid grid-cols-2 gap-2 rounded-card border border-ink/10 bg-surface p-4">
        {codes.map((code) => (
          <li key={code} className="text-body-strong tabular-nums text-ink-900">{code}</li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => copyCodes(codes.join('\n'))} className="btn-secondary text-control">
          <span aria-live="polite">{copied ? copy.codesCopied : copy.copyCodes}</span>
        </button>
        <button type="button" onClick={download} className="btn-secondary text-control">{copy.downloadCodes}</button>
      </div>

      <label htmlFor={checkboxId} className="flex cursor-pointer items-start gap-3 text-body text-ink">
        <input
          id={checkboxId}
          type="checkbox"
          checked={saved}
          onChange={(event) => setSaved(event.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-brand-700"
        />
        <span>{copy.savedConfirm}</span>
      </label>

      <SubmitButton type="button" onClick={onContinue} disabled={!saved} pending={pending}>
        {copy.continue}
      </SubmitButton>
    </div>
  );
}
