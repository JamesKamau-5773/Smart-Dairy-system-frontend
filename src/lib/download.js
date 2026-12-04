/** Saves a Blob to the device under `filename`. */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/**
 * The file name in a Content-Disposition header (`filename*=UTF-8''…` preferred over
 * `filename="…"`), or null when there is none or it can't be read.
 */
export function filenameFromContentDisposition(header) {
  if (typeof header !== 'string' || !header) return null;
  const encoded = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(header);
  if (encoded) {
    try {
      const name = decodeURIComponent(encoded[1].trim().replace(/^"|"$/g, ''));
      if (name) return name;
    } catch {
      // Badly encoded: fall back to the plain name.
    }
  }
  const plain = /filename\s*=\s*("([^"]*)"|[^;]+)/.exec(header);
  const name = plain ? (plain[2] ?? plain[1]).trim() : '';
  return name || null;
}

/** Whether this browser can hand these files to another app (navigator.canShare). */
export function canShareFiles(files) {
  try {
    return Boolean(navigator.canShare?.({ files }));
  } catch {
    return false;
  }
}

/** Whether this browser can hand a PDF to another app (WhatsApp, email). */
export function canSharePdf() {
  if (typeof File === 'undefined') return false;
  return canShareFiles([new File([''], 'file.pdf', { type: 'application/pdf' })]);
}
