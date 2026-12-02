import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ReportExportMenu from '../ReportExportMenu';
import { REPORT_FILES, useReportDownload } from '../../../hooks/useReportDownload';

vi.mock('../../../lib/apiClient', () => ({
  default: { get: vi.fn() },
  resolveBackendAssetUrl: vi.fn(),
}));

vi.mock('react-hot-toast', () => ({
  toast: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }),
}));

function Harness() {
  const report = useReportDownload({
    path: REPORT_FILES.farmPerformance,
    params: { start_date: '2025-12-02', end_date: '2026-12-02' },
    fileStem: 'farm_performance_2025-12-02_2026-12-02',
  });
  return <ReportExportMenu report={report} />;
}

const openMenu = () => fireEvent.click(screen.getByRole('button', { name: 'Download' }));
const menuLabels = () => screen.getAllByRole('menuitem').map((item) => item.textContent);

describe('ReportExportMenu', () => {
  const originalCanShare = navigator.canShare;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    if (originalCanShare === undefined) delete navigator.canShare;
    else navigator.canShare = originalCanShare;
  });

  it('lists the formats with PDF first, and no Share PDF where files can’t be shared', () => {
    delete navigator.canShare;
    render(<Harness />);
    openMenu();

    expect(menuLabels()).toEqual(['PDF', 'Excel', 'Word', 'CSV']);
    expect(screen.queryByRole('menuitem', { name: 'Share PDF' })).toBeNull();
  });

  it('offers Share PDF where the device can share files', () => {
    navigator.canShare = vi.fn(() => true);
    render(<Harness />);
    openMenu();

    expect(menuLabels()).toEqual(['PDF', 'Excel', 'Word', 'CSV', 'Share PDF']);
  });

  it('downloads the chosen format', () => {
    const report = { download: vi.fn(), sharePdf: vi.fn(), pending: null, canShare: false };
    render(<ReportExportMenu report={report} />);
    openMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Excel' }));

    expect(report.download).toHaveBeenCalledWith('xlsx');
  });

  it('turns the button off while the file is prepared', () => {
    render(<ReportExportMenu report={{ download: vi.fn(), sharePdf: vi.fn(), pending: 'pdf', canShare: false }} />);

    const button = screen.getByRole('button', { name: 'Preparing…' });
    expect(button.disabled).toBe(true);
  });
});
