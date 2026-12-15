import { useState } from 'react';

/**
 * Tracks whether an image at `src` failed to load, so its fallback can show instead. A new
 * `src` gets a fresh try.
 *
 * @param {string|null} src The image URL.
 * @returns {{ broken: boolean, onError: () => void }} Pass onError to the <img>.
 *
 * @example
 * const { broken, onError } = useBrokenImage(src);
 * return broken ? fallback : <img src={src} onError={onError} />;
 */
export function useBrokenImage(src) {
  const [failedSrc, setFailedSrc] = useState(null);
  return { broken: Boolean(src) && failedSrc === src, onError: () => setFailedSrc(src) };
}
