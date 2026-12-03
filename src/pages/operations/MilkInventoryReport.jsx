import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, subDays } from 'date-fns';
import { formatDate, formatShortDate } from '@/lib/dateFormat';
import { milkCopy } from '@/i18n/milk';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Calendar as CalendarIcon } from 'lucide-react';
import { reportsApi } from '@/lib/backendApi';
import { Skeleton } from '@/components/ui';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { formatLitres } from '@/lib/numberFormat';
import { shellCopy } from '../../i18n/shell';

// The page has no day/week/month control yet, so it always asks for day groups.
const GROUP_BY = 'day';

/** A litres figure for the chart: the backend's number, or null (a gap) when it sent none. */
const toChartFigure = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export default function MilkInventoryReport() {
  const [date, setDate] = useState({
    from: subDays(new Date(), 29),
    to: new Date(),
  });

  const [visibleLines, setVisibleLines] = useState({
    produced: true,
    sold: true,
    unsold: true,
  });

  const { data: reportData, isLoading, isError } = useQuery({
    queryKey: ['milkInventoryReport', date, GROUP_BY],
    queryFn: () => {
      const from = date.from ? format(date.from, 'yyyy-MM-dd') : undefined;
      const to = date.to ? format(date.to, 'yyyy-MM-dd') : undefined;
      return reportsApi.getMilkInventory(from, to, GROUP_BY);
    },
    enabled: !!date.from && !!date.to,
  });

  const handleToggleLine = (line) => {
    setVisibleLines(prev => ({ ...prev, [line]: !prev[line] }));
  };

  // Each group's totals and the grand totals are the backend's (GET /reports/milk-inventory):
  // nothing is added up here. Groups arrive newest first; the chart reads them oldest first.
  const groups = useMemo(() => (Array.isArray(reportData?.groups) ? reportData.groups : []), [reportData]);
  const summary = reportData?.summary ?? null;

  const chartData = useMemo(() => groups.slice().reverse().map((group) => ({
    label: formatShortDate(group.start_date),
    produced: toChartFigure(group.total_produced),
    sold: toChartFigure(group.total_sold),
    unsold: toChartFigure(group.total_unsold),
  })), [groups]);

  const copy = milkCopy.inventoryReport;
  return (
    <div className="animate-reveal space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-ink/10 pb-6 gap-4">
        <div>
          <h1 className="text-page-title text-ink m-0">
            {shellCopy.nav.items.milkInventory}
          </h1>
          <p className="text-body text-ink-muted mt-2 max-w-xl">
            {copy.subtitle}
          </p>
        </div>
      </div>

      <div className="card-machined p-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 border-b border-ink/10 pb-4">
          <h2 className="text-section-title text-brand">

            {copy.trend}
          </h2>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                id="date"
                variant={"outline"}
                className={cn(
                  "w-[280px] justify-start text-left text-control rounded-md border-ink/20",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" aria-hidden="true" />
                {date?.from ? (
                  date.to ? (
                    <>
                      {formatDate(date.from)} -{" "}
                      {formatDate(date.to)}
                    </>
                  ) : (
                    formatDate(date.from)
                  )
                ) : (
                  <span>{copy.pickDate}</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={date?.from}
                selected={date}
                onSelect={setDate}
                numberOfMonths={2}
              />
            </PopoverContent>
          </Popover>
        </div>
        <div className="flex items-center justify-end gap-6 mb-4">
          {Object.keys(visibleLines).map((lineKey) => (
            <label key={lineKey} className="flex items-center gap-2 cursor-pointer text-field-label text-ink-muted">
              <input
                type="checkbox"
                checked={visibleLines[lineKey]}
                onChange={() => handleToggleLine(lineKey)}
                className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand"
              />
              <span>{copy.lines[lineKey]}</span>
            </label>
          ))}
        </div>
        <div className="h-96">
          {isLoading ? (
            <Skeleton className="h-full w-full" />
          ) : isError ? (
            <div className="flex items-center justify-center h-full text-brand">
              {copy.loadFailed}
            </div>
          ) : chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="label" />
                <YAxis unit=" L" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.8)',
                    backdropFilter: 'blur(4px)',
                    border: '1px solid rgba(0, 0, 0, 0.1)',
                    borderRadius: '0.5rem',
                  }}
                />
                <Legend />
                {visibleLines.produced && <Line type="monotone" dataKey="produced" name={copy.legend.produced} stroke="#38BDF8" strokeWidth={2} />}
                {visibleLines.sold && <Line type="monotone" dataKey="sold" name={copy.legend.sold} stroke="#16a34a" strokeWidth={2} />}
                {visibleLines.unsold && <Line type="monotone" dataKey="unsold" name={copy.legend.unsold} stroke="#ef4444" strokeWidth={2} />}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-ink-muted">
              {copy.noData}
            </div>
          )}
        </div>
      </div>

      <div className="card-machined overflow-hidden !p-0">
        <div className="p-6 border-b border-ink/10">
          <h2 className="text-section-title text-ink">{copy.dailyRecords}</h2>
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead className="bg-surface-raised">
              <tr>
                <th className="p-4 text-label text-ink-muted">{copy.columns.date}</th>
                <th className="p-4 text-label text-ink-muted text-right">{copy.columns.produced}</th>
                <th className="p-4 text-label text-ink-muted text-right">{copy.columns.sold}</th>
                <th className="p-4 text-label text-ink-muted text-right">{copy.columns.unsold}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}><td colSpan="4" className="p-4"><Skeleton className="h-6 w-full" /></td></tr>
                ))
              ) : isError ? (
                <tr><td colSpan="4" className="p-6 text-center text-brand">{copy.loadFailed}</td></tr>
              ) : groups.length > 0 ? (
                groups.map((group) => (
                  <tr key={group.key ?? group.start_date} className="hover:bg-surface-raised transition-colors">
                    <td className="p-4 text-body text-ink">{formatDate(group.start_date)}</td>
                    <td className="p-4 text-body-strong text-ink text-right tabular-nums">{formatLitres(group.total_produced, { unit: false })}</td>
                    <td className="p-4 text-body-strong text-brand text-right tabular-nums">{formatLitres(group.total_sold, { unit: false })}</td>
                    <td className="p-4 text-body-strong text-brand-dark text-right tabular-nums">{formatLitres(group.total_unsold, { unit: false })}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="4" className="p-6 text-center text-ink-muted">{copy.noData}</td></tr>
              )}
            </tbody>
            {!isLoading && !isError && groups.length > 0 && summary && (
              <tfoot className="border-t border-ink/10 bg-surface-raised">
                <tr>
                  <th scope="row" className="p-4 text-label text-ink">{copy.rangeTotal}</th>
                  <td className="p-4 text-body-strong text-ink text-right tabular-nums">{formatLitres(summary.total_produced, { unit: false })}</td>
                  <td className="p-4 text-body-strong text-brand text-right tabular-nums">{formatLitres(summary.total_sold, { unit: false })}</td>
                  <td className="p-4 text-body-strong text-brand-dark text-right tabular-nums">{formatLitres(summary.total_unsold, { unit: false })}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        <div className="divide-y divide-ink/10 md:hidden">
          {isLoading ? Array.from({ length: 5 }).map((_, i) => <div key={i} className="p-4"><Skeleton className="h-20 w-full" /></div>)
            : isError ? <p className="p-5 text-center text-body text-brand">{copy.loadFailed}</p>
              : groups.map((group) => (
                <article key={group.key ?? group.start_date} className="grid grid-cols-2 gap-3 p-4 text-body">
                  <div className="col-span-2 text-body-strong text-ink">{formatDate(group.start_date)}</div>
                  <div><p className="text-meta text-ink-muted">{copy.lines.produced}</p><p className="mt-1 text-body-strong tabular-nums text-ink">{formatLitres(group.total_produced)}</p></div>
                  <div><p className="text-meta text-ink-muted">{copy.lines.sold}</p><p className="mt-1 text-body-strong tabular-nums text-brand">{formatLitres(group.total_sold)}</p></div>
                  <div className="col-span-2"><p className="text-meta text-ink-muted">{copy.lines.unsold}</p><p className="mt-1 text-body-strong tabular-nums text-ink">{formatLitres(group.total_unsold)}</p></div>
                </article>
              ))}
          {!isLoading && !isError && groups.length > 0 && summary && (
            <article className="grid grid-cols-2 gap-3 bg-surface-raised p-4 text-body">
              <div className="col-span-2 text-body-strong text-ink">{copy.rangeTotal}</div>
              <div><p className="text-meta text-ink-muted">{copy.lines.produced}</p><p className="mt-1 text-body-strong tabular-nums text-ink">{formatLitres(summary.total_produced)}</p></div>
              <div><p className="text-meta text-ink-muted">{copy.lines.sold}</p><p className="mt-1 text-body-strong tabular-nums text-brand">{formatLitres(summary.total_sold)}</p></div>
              <div className="col-span-2"><p className="text-meta text-ink-muted">{copy.lines.unsold}</p><p className="mt-1 text-body-strong tabular-nums text-ink">{formatLitres(summary.total_unsold)}</p></div>
            </article>
          )}
          {!isLoading && !isError && groups.length === 0 && <p className="p-5 text-center text-body text-ink-muted">{copy.noData}</p>}
        </div>
      </div>
    </div>
  );
}
