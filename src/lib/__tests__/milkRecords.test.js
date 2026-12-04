import { afterEach, describe, expect, it } from 'vitest';
import { needsAction, normalizeDailyYieldRow, normalizeYieldRow, statusEmphasis, vsAverage } from '../milkRecords';
import { formatFarmTime, setFarmTimeZone } from '../localDate';

describe('normalizeYieldRow (API → milk record)', () => {
  const api = {
    id: 812,
    cow_id: 7,
    cow_tag: '002',
    cow_name: 'Joyce',
    amount: 6.0,
    session: 'Morning',
    status: 'RECORDED',
    milker_name: 'Wanjiru',
    recorded_by_name: 'Kamau',
    recorded_via: 'app',
    avg_litres: '6.9',
    vs_avg_litres: '-0.9',
    significant_drop: false,
    timestamp: '2026-11-18T03:12:00+00:00',
    bucket: { year: '2026', month: '2026-11', week: '2026-W47', day: '2026-11-18' },
  };

  it('maps each field the phone list shows from its API field', () => {
    expect(normalizeYieldRow(api)).toMatchObject({
      id: 812,
      day: '2026-11-18',
      timestamp: '2026-11-18T03:12:00+00:00',
      cowName: 'Joyce',
      cowId: '002',
      amount: 6.0,
      session: 'Morning',
      status: 'Pending',
      milker: 'Wanjiru',
      recordedBy: 'Kamau',
      avgLitres: '6.9',
      vsAvgLitres: '-0.9',
      significantDrop: false,
      recordedByIsMilker: null,
      recordedAt: null,
    });
  });

  it('reads the backend’s statuses, and never assumes one', () => {
    expect(normalizeYieldRow({ ...api, status: 'VERIFIED' }).status).toBe('Verified');
    expect(normalizeYieldRow({ ...api, status: 'FLAGGED' }).status).toBe('Flagged');
    expect(normalizeYieldRow({ ...api, status: 'ISOLATED' }).status).toBe('Isolated');
    expect(normalizeYieldRow({ ...api, status: null }).status).toBeNull();
  });

  it('takes "same as milker" and the entry time only from the backend (BR-029)', () => {
    expect(normalizeYieldRow({ ...api, recorded_by_is_milker: true }).recordedByIsMilker).toBe(true);
    expect(normalizeYieldRow({ ...api, recorded_by_is_milker: false }).recordedByIsMilker).toBe(false);
    expect(normalizeYieldRow({ ...api, recorded_by_is_milker: 'yes' }).recordedByIsMilker).toBeNull();
    expect(normalizeYieldRow({ ...api, recorded_at: '2026-11-18T03:20:00+00:00' }).recordedAt).toBe('2026-11-18T03:20:00+00:00');
  });
});

describe('normalizeDailyYieldRow: a slim session entry (BR-048)', () => {
  const day = {
    key: '2026-12-04|7', cow_id: 7, cow_tag: 'SF-009', cow_name: 'Upendo', day: '2026-12-04',
    bucket: { year: '2026', month: '2026-12', day: '2026-12-04' }, total_litres: '6.0', status: 'VERIFIED',
  };
  // Exactly the slim entry's fields (backend docs/contracts/production-log.md, BR-048).
  const slim = { id: 9812, litres: '6.0', status: 'VERIFIED', record_count: 1, milker_id: 3, milker_name: 'Wanjiru', recorded_by: 4, recorded_by_name: null, recorded_by_is_milker: false, recorded_via: 'app', timestamp: '2026-12-04T03:10:00+00:00', verified_at: null, verified_by_name: null };

  it('takes the cow, the bucket and the milking date from the day, for the edit form and delete', () => {
    const morning = normalizeDailyYieldRow({ ...day, sessions: { Morning: slim, Evening: null } }).sessions.Morning;
    expect(morning).toMatchObject({ id: 9812, session: 'Morning', cowId: 'SF-009', cowName: 'Upendo', animalRefId: 'SF-009', date: '2026-12-04', day: '2026-12-04', milkerId: 3, recordedById: 4, amount: '6.0' });
  });

  it('takes who verified it from the server’s name only, null when it sends none (BR-047)', () => {
    const named = normalizeDailyYieldRow({ ...day, sessions: { Morning: { ...slim, verified_at: '2026-12-04T05:00:00+00:00', verified_by_name: 'Wanjiru Kamau' } } });
    expect(named.sessions.Morning).toMatchObject({ verifiedAt: '2026-12-04T05:00:00+00:00', verifiedBy: 'Wanjiru Kamau' });
    expect(normalizeDailyYieldRow({ ...day, sessions: { Morning: slim } }).sessions.Morning.verifiedBy).toBeNull();
  });

  it('keeps the entry’s own values while it sends them', () => {
    const full = { ...slim, cow_tag: 'SF-009', cow_name: 'Upendo B', milkingDate: '2026-12-03', bucket: { day: '2026-12-03' } };
    const morning = normalizeDailyYieldRow({ ...day, sessions: { Morning: full } }).sessions.Morning;
    expect(morning).toMatchObject({ cowName: 'Upendo B', date: '2026-12-03', day: '2026-12-03' });
  });
});

describe('vsAverage', () => {
  it('turns the backend’s signed litres into a direction and a size', () => {
    expect(vsAverage('-0.9')).toEqual({ direction: 'down', litres: '0.9 L' });
    expect(vsAverage(0.3)).toEqual({ direction: 'up', litres: '0.3 L' });
    expect(vsAverage('2')).toEqual({ direction: 'up', litres: '2.0 L' });
    expect(vsAverage('−1.4')).toEqual({ direction: 'down', litres: '1.4 L' });
  });

  it('says "level" for zero and null when the backend sent nothing', () => {
    expect(vsAverage('0.0')).toEqual({ direction: 'level', litres: '0.0 L' });
    expect(vsAverage(null)).toBeNull();
    expect(vsAverage('')).toBeNull();
    expect(vsAverage('n/a')).toBeNull();
  });
});

describe('statusEmphasis', () => {
  it('marks only exceptions: Pending outlined, Flagged and Isolated solid', () => {
    expect(statusEmphasis('Verified')).toBeNull();
    expect(statusEmphasis('Pending')).toBe('outline');
    expect(statusEmphasis('Flagged')).toBe('solid');
    expect(statusEmphasis('Isolated')).toBe('solid');
    expect(statusEmphasis(null)).toBeNull();
  });

  it('counts only Flagged and Isolated as needing action (the solid badge)', () => {
    expect(['Verified', 'Pending', 'Flagged', 'Isolated', null].map(needsAction)).toEqual([false, false, true, true, false]);
  });
});

describe('formatFarmTime', () => {
  afterEach(() => setFarmTimeZone('UTC'));

  it('shows the clock time in the farm’s timezone from the backend', () => {
    setFarmTimeZone('Africa/Nairobi');
    expect(formatFarmTime('2026-11-18T03:12:00Z')).toBe('06:12');
    setFarmTimeZone('Africa/Lagos');
    expect(formatFarmTime('2026-11-18T03:12:00Z')).toBe('04:12');
  });

  it('is null for a missing or unreadable time', () => {
    expect(formatFarmTime(null)).toBeNull();
    expect(formatFarmTime('not a date')).toBeNull();
  });
});
