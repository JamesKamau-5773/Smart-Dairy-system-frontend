import OverflowMenu from '../ui/OverflowMenu';
import { REPORT_FORMATS } from '../../hooks/useReportDownload';
import { commonCopy } from '../../i18n/common';

/**
 * "Download" with a format menu (PDF, Excel, Word, CSV), plus "Share PDF" where the device can
 * share files (the phone's share sheet, e.g. WhatsApp). `report` is useReportDownload's result.
 */
export default function ReportExportMenu({ report, align = 'end' }) {
  const copy = commonCopy.reportExport;
  const { download, sharePdf, pending, canShare } = report;
  const busy = pending !== null;

  const items = [
    ...REPORT_FORMATS.map((format) => ({ key: format, label: copy.formats[format], onSelect: () => download(format) })),
    canShare && { key: 'share', label: copy.sharePdf, onSelect: sharePdf },
  ];

  return (
    <OverflowMenu
      label={copy.menuLabel}
      triggerText={busy ? copy.preparing : copy.download}
      disabled={busy}
      align={align}
      items={items}
    />
  );
}
