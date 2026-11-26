import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * `[copied, copy]`: `copy(text)` puts text on the clipboard and sets `copied` for two seconds.
 * A blocked clipboard leaves `copied` false; the text is still on screen to read.
 */
export function useCopyToClipboard() {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, []);

  return [copied, copy];
}
