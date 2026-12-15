import { useRef } from 'react';
import { useFocusTrap } from './useFocusTrap';

/**
 * The behaviour every modal dialog shares, whatever it looks like: it is announced as a modal
 * dialog, focus moves in and stays inside while open, Escape calls `onClose`, and focus goes
 * back to the opener on close (useFocusTrap). Spread the returned props on the dialog element.
 *
 * @param {boolean} isOpen Whether the dialog is open.
 * @param {object} [options]
 * @param {() => void} [options.onClose] What Escape does; usually the close handler.
 *
 * @example
 * const dialogProps = useModalDialog(isOpen, { onClose });
 * <div {...dialogProps} aria-label="…">…</div>
 */
export function useModalDialog(isOpen, { onClose } = {}) {
  const ref = useRef(null);
  useFocusTrap(ref, isOpen, { onEscape: onClose });
  return { ref, role: 'dialog', 'aria-modal': 'true', tabIndex: -1 };
}
