import { useState } from 'react';
import { useDataSaver } from '../../hooks/useDataSaver';
import { commonCopy } from '../../i18n/common';

/**
 * A cow photo that respects data saver: when it's on, the photo isn't downloaded until the
 * farmer taps "Show photo". `fallback` renders when there is no photo at all, and in its place
 * when the stored file can't be loaded (the backend answers 404 FILE_NOT_AVAILABLE, which an
 * <img> can't read, so any failed load counts).
 */
export default function CowPhoto({ src, alt, size, fallback = null, className = 'h-full w-full object-cover' }) {
  const [dataSaver] = useDataSaver();
  const [revealed, setRevealed] = useState(false);
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || failedSrc === src) return fallback;

  if (dataSaver && !revealed) {
    return (
      <button
        type="button"
        onClick={() => setRevealed(true)}
        className="flex h-full w-full items-center justify-center text-brand hover:bg-brand-50"
        title={commonCopy.photo.dataSaverHint}
      >
        <span className="text-meta">{commonCopy.photo.show}</span>
      </button>
    );
  }

  return <img src={src} alt={alt} width={size} height={size} loading="lazy" decoding="async" className={className} onError={() => setFailedSrc(src)} />;
}
