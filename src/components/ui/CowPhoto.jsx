import { useState } from 'react';
import { useBrokenImage } from '../../hooks/useBrokenImage';
import { useDataSaver } from '../../hooks/useDataSaver';
import { commonCopy } from '../../i18n/common';
import PhotoViewer from './PhotoViewer';

/**
 * A cow photo that respects data saver: when it's on, the photo isn't downloaded until the
 * farmer taps "Show photo". `fallback` renders when there is no photo at all, and in its place
 * when the stored file can't be loaded (the backend answers 404 FILE_NOT_AVAILABLE, which an
 * <img> can't read, so any failed load counts). With `openable`, tapping the photo opens it
 * full-screen; the fallback and the data-saver button never open anything.
 */
export default function CowPhoto({ src, alt, size, fallback = null, openable = false, className = 'h-full w-full object-cover' }) {
  const [dataSaver] = useDataSaver();
  const [revealed, setRevealed] = useState(false);
  const { broken, onError } = useBrokenImage(src);
  const [viewing, setViewing] = useState(false);

  if (!src || broken) return fallback;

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

  const photo = <img src={src} alt={alt} width={size} height={size} loading="lazy" decoding="async" className={className} onError={onError} />;
  if (!openable) return photo;

  return (
    <>
      <button
        type="button"
        onClick={() => setViewing(true)}
        aria-label={commonCopy.photo.view}
        className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40"
      >
        {photo}
      </button>
      <PhotoViewer isOpen={viewing} onClose={() => setViewing(false)} src={src} alt={alt} fallback={fallback} />
    </>
  );
}
