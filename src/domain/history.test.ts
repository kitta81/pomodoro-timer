import { describe, expect, it } from 'vitest';
import {
  HISTORY_RETENTION_DAYS,
  lastNDays,
  recordFocusSession,
  shortDateLabel,
  toDateString,
  type HistoryDay,
} from './history';

describe('toDateString', () => {
  it('ローカルの日付を YYYY-MM-DD にする', () => {
    expect(toDateString(new Date(2026, 11, 12, 9, 30))).toBe('2026-12-12');
    expect(toDateString(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('shortDateLabel', () => {
  it('YYYY-MM-DD を M/D にする', () => {
    expect(shortDateLabel('2026-12-12')).toBe('12/12');
    expect(shortDateLabel('2026-01-05')).toBe('1/5');
  });
});

describe('recordFocusSession', () => {
  it('初めての日は1件の記録を作る', () => {
    expect(recordFocusSession([], '2026-12-12', 1500)).toEqual([
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500 },
    ]);
  });

  it('同じ日の記録は回数と時間を加算する', () => {
    const history: HistoryDay[] = [{ date: '2026-12-12', sessions: 1, focusSeconds: 1500 }];
    expect(recordFocusSession(history, '2026-12-12', 1500)).toEqual([
      { date: '2026-12-12', sessions: 2, focusSeconds: 3000 },
    ]);
  });

  it('違う日は新しい記録を追加し、日付順に並べる', () => {
    const history: HistoryDay[] = [{ date: '2026-12-12', sessions: 1, focusSeconds: 1500 }];
    expect(recordFocusSession(history, '2026-12-10', 1500)).toEqual([
      { date: '2026-12-10', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500 },
    ]);
  });

  it('保持期間（14日）より古い記録は捨てる', () => {
    const history: HistoryDay[] = [
      { date: '2026-11-20', sessions: 3, focusSeconds: 4500 },
      { date: '2026-12-11', sessions: 1, focusSeconds: 1500 },
    ];
    expect(recordFocusSession(history, '2026-12-12', 1500)).toEqual([
      { date: '2026-12-11', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500 },
    ]);
    expect(HISTORY_RETENTION_DAYS).toBe(14);
  });

  it('元の配列を変えない', () => {
    const history: HistoryDay[] = [{ date: '2026-12-12', sessions: 1, focusSeconds: 1500 }];
    recordFocusSession(history, '2026-12-12', 1500);
    expect(history).toEqual([{ date: '2026-12-12', sessions: 1, focusSeconds: 1500 }]);
  });
});

describe('lastNDays', () => {
  it('直近N日分を返し、記録の無い日は0で埋める', () => {
    const history: HistoryDay[] = [
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000 },
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500 },
    ];
    expect(lastNDays(history, 7, '2026-12-12')).toEqual([
      { date: '2026-12-06', sessions: 0, focusSeconds: 0 },
      { date: '2026-12-07', sessions: 0, focusSeconds: 0 },
      { date: '2026-12-08', sessions: 0, focusSeconds: 0 },
      { date: '2026-12-09', sessions: 0, focusSeconds: 0 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000 },
      { date: '2026-12-11', sessions: 0, focusSeconds: 0 },
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500 },
    ]);
  });

  it('履歴が空でもN日分の0を返す', () => {
    expect(lastNDays([], 7, '2026-12-12')).toHaveLength(7);
    expect(lastNDays([], 7, '2026-12-12')[6]).toEqual({
      date: '2026-12-12',
      sessions: 0,
      focusSeconds: 0,
    });
  });
});
