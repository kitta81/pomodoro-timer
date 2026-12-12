import type { HistoryDay } from './types';

export type { HistoryDay } from './types';

/** 日別の履歴を保持する日数 */
export const HISTORY_RETENTION_DAYS = 14;

/** ローカルの日付を YYYY-MM-DD にする */
export function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidHistoryDay(value: unknown): value is HistoryDay {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const day = value as Record<string, unknown>;
  const validCount = (v: unknown): boolean =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0;
  return (
    typeof day['date'] === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(day['date']) &&
    validCount(day['sessions']) &&
    validCount(day['focusSeconds'])
  );
}

/** 保存データの履歴が正しい形か検証する */
export function isValidHistory(value: unknown): value is HistoryDay[] {
  return Array.isArray(value) && value.every(isValidHistoryDay);
}

/** 集中セッションの完了を当日の履歴に記録する。古い記録は14日分だけ残す */
export function recordFocusSession(
  history: HistoryDay[],
  date: Date,
  focusSeconds: number,
): HistoryDay[] {
  const today = toDateString(date);
  const cutoff = new Date(date);
  cutoff.setDate(cutoff.getDate() - (HISTORY_RETENTION_DAYS - 1));
  const cutoffString = toDateString(cutoff);
  const updated = history.some((day) => day.date === today)
    ? history.map((day) =>
        day.date === today
          ? { ...day, sessions: day.sessions + 1, focusSeconds: day.focusSeconds + focusSeconds }
          : day,
      )
    : [...history, { date: today, sessions: 1, focusSeconds }];
  return updated.filter((day) => day.date >= cutoffString);
}

/** 指定した日の集中時間の合計（秒）を返す。記録がなければ0 */
export function todayFocusSeconds(history: HistoryDay[], date: Date): number {
  const today = toDateString(date);
  return history.find((day) => day.date === today)?.focusSeconds ?? 0;
}
