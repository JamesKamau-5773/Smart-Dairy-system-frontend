import { useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { getApiErrorMessage, reportsApi } from '../lib/backendApi';
import { downloadBlob } from '../lib/download';
import { canSharePdf } from '../lib/receipt';
import { commonCopy } from '../i18n/common';

/** The formats the backend exports, in menu order (PDF first). */
export const REPORT_FORMATS = Object.freeze(['pdf', 'xlsx', 'docx', 'csv']);

/** The report files the backend builds. */
export const REPORT_FILES = Object.freeze({
  buyerStatement: '/reports/buyer-statement',
  farmPerformance: '/reports/farm-performance',
});

/**
 * Downloads (or shares) a report file the backend builds. The backend checks the dates and the
 * format and names the file; this only asks for it and hands it over. One action runs at a time.
 *
 * @param {object} options
 * @param {string} options.path One of REPORT_FILES.
 * @param {object} options.params Query parameters (dates, buyer); `format` is added per request.
 * @param {string} options.fileStem The name to use, without extension, when the backend's
 *   Content-Disposition can't be read.
 * @returns {{ download: (format: string) => Promise<void>, sharePdf: () => Promise<void>,
 *   pending: string|null, canShare: boolean }} `pending` is the format (or 'share') being prepared.
 */
export function useReportDownload({ path, params, fileStem }) {
  const copy = commonCopy.reportExport;
  const [pending, setPending] = useState(null);
  const [canShare] = useState(() => canSharePdf());
  const busy = useRef(false);
  // The PDF fetched for a share the browser refused (the tap was too long ago): a second tap
  // shares it straight away instead of fetching it again.
  const readyPdf = useRef(null);
  const requestKey = JSON.stringify([path, params]);

  const fetchFile = async (format) => {
    const { blob, filename } = await reportsApi.downloadReportFile(path, { ...params, format });
    return { blob, filename: filename || `${fileStem}.${format}` };
  };

  const run = async (action, work) => {
    if (busy.current) return;
    busy.current = true;
    setPending(action);
    try {
      await work();
    } catch (error) {
      toast.error(getApiErrorMessage(error, copy.failed));
    } finally {
      busy.current = false;
      setPending(null);
    }
  };

  const download = (format) => run(format, async () => {
    const { blob, filename } = await fetchFile(format);
    downloadBlob(blob, filename);
  });

  const sharePdf = () => run('share', async () => {
    let file = readyPdf.current?.key === requestKey ? readyPdf.current.file : null;
    if (!file) {
      const { blob, filename } = await fetchFile('pdf');
      file = new File([blob], filename, { type: blob.type || 'application/pdf' });
    }
    readyPdf.current = null;
    try {
      await navigator.share({ files: [file], title: file.name });
    } catch (shareError) {
      if (shareError?.name === 'NotAllowedError') {
        readyPdf.current = { key: requestKey, file };
        toast(copy.shareTapAgain);
      } else if (shareError?.name !== 'AbortError') {
        toast.error(copy.shareFailed);
      }
    }
  });

  return { download, sharePdf, pending, canShare };
}
