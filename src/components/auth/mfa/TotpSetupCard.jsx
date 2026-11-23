import { QRCodeSVG } from 'qrcode.react';
import { useCopyToClipboard } from '../../../hooks/useCopyToClipboard';
import { groupKey } from '../../../lib/mfaCodes';
import { authCopy } from '../../../i18n/auth';

const { mfa: copy } = authCopy;

/**
 * The authenticator setup: a QR code drawn here in the browser from the backend's otpauth:// URI
 * (the secret never goes to any other service), and the key for typing it in by hand.
 */
export default function TotpSetupCard({ otpauthUri, secret }) {
  const [copied, copyKey] = useCopyToClipboard();

  return (
    <div className="space-y-4">
      <p className="text-body text-ink">{copy.scanStep}</p>
      <div className="flex justify-center rounded-card border border-ink/10 bg-white p-4">
        <QRCodeSVG value={otpauthUri} size={184} level="M" marginSize={2} title={copy.qrLabel} role="img" aria-label={copy.qrLabel} />
      </div>
      <div className="rounded-card border border-ink/10 bg-surface p-4">
        <p className="text-meta text-ink-muted">{copy.manualKey}</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <span className="min-w-0 break-all text-body-strong tabular-nums text-ink-900" data-testid="totp-secret">{groupKey(secret)}</span>
          <button type="button" onClick={() => copyKey(String(secret ?? '').replace(/\s+/g, ''))} className="btn-ghost shrink-0 text-control">
            <span aria-live="polite">{copied ? copy.keyCopied : copy.copyKey}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
