import { useRef } from 'react';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { commonCopy } from '../../i18n/common';

/**
 * A photo shown full-screen over a dark backdrop, fitted to the screen. The close button,
 * Escape, or a tap anywhere outside the photo closes it; focus returns to the opener.
 *
 * @example
 * <PhotoViewer isOpen={open} onClose={() => setOpen(false)} src={url} alt="Neema" />
 */
export default function PhotoViewer({ isOpen, onClose, src, alt }) {
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef, isOpen, { onEscape: onClose });

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      tabIndex={-1}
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
      <img src={src} alt={alt} decoding="async" className="max-h-full max-w-full rounded-md object-contain" />
    </div>,
    document.body,
  );
}
