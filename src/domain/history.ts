import type { HistoryDay } from './types';

export type { HistoryDay } from './types';

/** 履歴の保持日数 */
export const HISTORY_RETENTION_DAYS = 14;

/** グラフに表示する日数 */
export const HISTORY_GRAPH_DAYS = 7;

/** ローカルの日付を YYYY-MM-DD にする */
export function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** 日付文字列に日数を加える（YYYY-MM-DD のまま返す） */
function addDays(dateString: string, days: number): string {
  const [year, month, day] = dateString.split('-').map(Number);
  // 正午で生成する。00:00 だと夏時間の移行日などに日付がずれることがあるため
  return toDateString(new Date(year, month - 1, day + days, 12));
}

/** YYYY-MM-DD を M/D の表示用ラベルにする（漢字は使わない） */
export function shortDateLabel(dateString: string): string {
  const parts = dateString.split('-');
  return `${Number(parts[1])}/${Number(parts[2])}`;
}

/** 集中セッション1回分を履歴に記録する。保持期間より古い記録は捨てる */
export function recordFocusSession(
  history: HistoryDay[],
  dateString: string,
  focusSeconds: number,
): HistoryDay[] {
  const cutoff = addDays(dateString, -(HISTORY_RETENTION_DAYS - 1));
  const kept = history.filter((day) => day.date >= cutoff);
  const index = kept.findIndex((day) => day.date === dateString);
  if (index === -1) {
    return [...kept, { date: dateString, sessions: 1, focusSeconds }].sort((a, b) =>
      a.date < b.date ? -1 : 1,
    );
  }
  const next = [...kept];
  next[index] = {
    date: dateString,
    sessions: kept[index].sessions + 1,
    focusSeconds: kept[index].focusSeconds + focusSeconds,
  };
  return next;
}

/** 直近N日分の記録を返す。記録の無い日は0で埋める */
export function lastNDays(history: HistoryDay[], days: number, todayString: string): HistoryDay[] {
  const byDate = new Map(history.map((day) => [day.date, day]));
  const result: HistoryDay[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(todayString, -i);
    const found = byDate.get(date);
    result.push(found ?? { date, sessions: 0, focusSeconds: 0 });
  }
  return result;
}

/** 履歴データの形が正しいかどうか */
export function isValidHistory(value: unknown): value is HistoryDay[] {
  if (!Array.isArray(value)) {
    return false;
  }
  return value.every((day) => {
    if (typeof day !== 'object' || day === null) {
      return false;
    }
    const entry = day as Record<string, unknown>;
    const validCount = (v: unknown): boolean =>
      typeof v === 'number' && Number.isInteger(v) && v >= 0;
    return (
      typeof entry['date'] === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(entry['date']) &&
      validCount(entry['sessions']) &&
      validCount(entry['focusSeconds'])
    );
  });
}
