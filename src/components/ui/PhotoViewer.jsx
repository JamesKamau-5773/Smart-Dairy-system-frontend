import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useBrokenImage } from '../../hooks/useBrokenImage';
import { useModalDialog } from '../../hooks/useModalDialog';
import { commonCopy } from '../../i18n/common';

/**
 * A photo shown full-screen over a dark backdrop, fitted to the screen. It behaves like every
 * other modal dialog (useModalDialog); only the look differs. The close button, Escape, or a
 * tap anywhere outside the photo closes it. If the photo can't load, `fallback` shows instead.
 * No touch-action is set, so the browser's own pinch-zoom keeps working.
 *
 * @example
 * <PhotoViewer isOpen={open} onClose={() => setOpen(false)} src={url} alt="Photo of Neema" fallback="N" />
 */
export default function PhotoViewer({ isOpen, onClose, src, alt, fallback = null }) {
  const dialogProps = useModalDialog(isOpen, { onClose });
  const { broken, onError } = useBrokenImage(src);

  if (!isOpen) return null;

  return createPortal(
    <div
      {...dialogProps}
      aria-label={alt}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-brand-dark/90 p-4 outline-none sm:p-12"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={commonCopy.modal.close}
        className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-md text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <X size={24} aria-hidden="true" />
      </button>
      {broken ? (
        <div className="flex h-32 w-32 items-center justify-center rounded-full bg-surface text-section-title text-brand">{fallback}</div>
      ) : (
        <img src={src} alt={alt} decoding="async" onError={onError} className="max-h-full max-w-full rounded-md object-contain" />
      )}
    </div>,
    document.body,
  );
}
