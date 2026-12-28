import type { HistoryDay } from './types';

export type { HistoryDay } from './types';

/** 日別の履歴を保持する日数。月間合計のため、31日ある月の初日が月末でも残る31日分 */
export const HISTORY_RETENTION_DAYS = 31;

/** グラフに表示する日数 */
export const HISTORY_GRAPH_DAYS = 7;

/** 週間合計の対象日数（今日を含む過去7日分） */
export const WEEKLY_TOTAL_DAYS = 7;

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

/** 曜日の表示用ラベル（日曜始まり、英語3文字。漢字は使わない） */
const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** YYYY-MM-DD の曜日を英語3文字のラベルにする */
export function weekdayLabel(dateString: string): string {
  const [year, month, day] = dateString.split('-').map(Number);
  // 正午で生成する。00:00 だと夏時間の移行日などに日付がずれることがあるため
  return WEEKDAY_LABELS[new Date(year, month - 1, day, 12).getDay()];
}

/** 履歴1日分を検証して取り出す。不正なら null。休憩時間は必須でない場合0で補う */
function parseHistoryDay(
  value: unknown,
  requireBreakSeconds: boolean,
  requireBreakSessions = false,
): HistoryDay | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const day = value as Record<string, unknown>;
  const validCount = (v: unknown): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0;
  if (
    typeof day['date'] !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(day['date']) ||
    !validCount(day['sessions']) ||
    !validCount(day['focusSeconds']) ||
    (requireBreakSeconds && !validCount(day['breakSeconds'])) ||
    (requireBreakSessions && !validCount(day['breakSessions']))
  ) {
    return null;
  }
  return {
    date: day['date'],
    sessions: day['sessions'],
    focusSeconds: day['focusSeconds'],
    breakSeconds: validCount(day['breakSeconds']) ? day['breakSeconds'] : 0,
    breakSessions: validCount(day['breakSessions']) ? day['breakSessions'] : 0,
  };
}

/** 保存データの履歴が正しい形か検証する */
export function isValidHistory(value: unknown): value is HistoryDay[] {
  return (
    Array.isArray(value) &&
    (value as unknown[]).every((day) => parseHistoryDay(day, true, true) !== null)
  );
}

/**
 * v6以前の履歴（休憩回数なし。v5以前は休憩時間もなし）をv7の形へ移行する。
 * 正しい形でなければ null を返す（呼び出し側で空の履歴にする）
 */
export function migrateLegacyHistory(value: unknown): HistoryDay[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const migrated = (value as unknown[]).map((day) => parseHistoryDay(day, false));
  return migrated.every((day): day is HistoryDay => day !== null) ? migrated : null;
}

/** 集中セッションの完了を当日の履歴に記録する。古い記録は31日分だけ残す */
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
    : [...history, { date: today, sessions: 1, focusSeconds, breakSeconds: 0, breakSessions: 0 }];
  return updated
    .filter((day) => day.date >= cutoffString)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** 休憩の完了を当日の履歴に記録する。古い記録は31日分だけ残す */
export function recordBreakSession(
  history: HistoryDay[],
  date: Date,
  breakSeconds: number,
): HistoryDay[] {
  const today = toDateString(date);
  const cutoff = new Date(date);
  cutoff.setDate(cutoff.getDate() - (HISTORY_RETENTION_DAYS - 1));
  const cutoffString = toDateString(cutoff);
  const updated = history.some((day) => day.date === today)
    ? history.map((day) =>
        day.date === today
          ? {
              ...day,
              breakSeconds: day.breakSeconds + breakSeconds,
              breakSessions: day.breakSessions + 1,
            }
          : day,
      )
    : [...history, { date: today, sessions: 0, focusSeconds: 0, breakSeconds, breakSessions: 1 }];
  return updated
    .filter((day) => day.date >= cutoffString)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** 指定した日の集中時間の合計（秒）を返す。記録がなければ0 */
export function todayFocusSeconds(history: HistoryDay[], date: Date): number {
  const today = toDateString(date);
  return history.find((day) => day.date === today)?.focusSeconds ?? 0;
}

/**
 * 指定した日の完了セッション数を返す。記録がなければ0
 */
export function todaySessions(history: HistoryDay[], date: Date): number {
  const today = toDateString(date);
  return history.find((day) => day.date === today)?.sessions ?? 0;
}

/** 今日を含む過去7日分の集中時間の合計（秒）を返す。期間外と未来日の記録は含めない */
export function weeklyFocusSeconds(history: HistoryDay[], date: Date): number {
  const today = toDateString(date);
  // 記録の無い日のダミーは作らず、期間内の記録だけを合計する（毎秒の再描画で呼ばれるため）
  const limit = toDateString(
    new Date(date.getFullYear(), date.getMonth(), date.getDate() - (WEEKLY_TOTAL_DAYS - 1)),
  );
  return history
    .filter((day) => day.date >= limit && day.date <= today)
    .reduce((sum, day) => sum + day.focusSeconds, 0);
}

/** 今日を含む過去7日分の1日平均集中時間（秒、四捨五入）を返す。記録のない日も0として含める */
export function weeklyDailyAverageFocusSeconds(history: HistoryDay[], date: Date): number {
  return Math.round(weeklyFocusSeconds(history, date) / WEEKLY_TOTAL_DAYS);
}

/**
 * 今日を含む過去7日分の集中時間合計の、その前7日分に対する増減率（整数%）を返す。
 * 前の7日が0で直近も0なら0、前の7日が0で直近に記録があれば増減率が定義できないためnull。
 * 未来日の記録は含めない。
 */
export function weeklyFocusChangePercent(history: HistoryDay[], date: Date): number | null {
  const current = weeklyFocusSeconds(history, date);
  // 正午で生成する。00:00 だと夏時間の移行日などに日付がずれることがあるため
  const previousEnd = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() - WEEKLY_TOTAL_DAYS,
    12,
  );
  const previous = weeklyFocusSeconds(history, previousEnd);
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }
  return Math.round(((current - previous) / previous) * 100);
}

/** 今日を含む過去7日分の休憩回数の合計を返す。期間外と未来日の記録は含めない */
export function weeklyBreakSessions(history: HistoryDay[], date: Date): number {
  const today = toDateString(date);
  const limit = toDateString(
    new Date(date.getFullYear(), date.getMonth(), date.getDate() - (WEEKLY_TOTAL_DAYS - 1)),
  );
  return history
    .filter((day) => day.date >= limit && day.date <= today)
    .reduce((sum, day) => sum + day.breakSessions, 0);
}

/** 今日を含む過去7日分の休憩時間の合計（秒）を返す。期間外と未来日の記録は含めない */
export function weeklyBreakSeconds(history: HistoryDay[], date: Date): number {
  const today = toDateString(date);
  const limit = toDateString(
    new Date(date.getFullYear(), date.getMonth(), date.getDate() - (WEEKLY_TOTAL_DAYS - 1)),
  );
  return history
    .filter((day) => day.date >= limit && day.date <= today)
    .reduce((sum, day) => sum + day.breakSeconds, 0);
}

/** 今月1日から指定した日までの集中時間の合計（秒）を返す。先月と未来日の記録は含めない */
export function monthlyFocusSeconds(history: HistoryDay[], date: Date): number {
  const today = toDateString(date);
  const monthStart = `${today.slice(0, 7)}-01`;
  return history
    .filter((day) => day.date >= monthStart && day.date <= today)
    .reduce((sum, day) => sum + day.focusSeconds, 0);
}

/** 今月1日から指定した日までの完了セッション数の合計を返す。先月と未来日の記録は含めない */
export function monthlySessions(history: HistoryDay[], date: Date): number {
  const today = toDateString(date);
  const monthStart = `${today.slice(0, 7)}-01`;
  return history
    .filter((day) => day.date >= monthStart && day.date <= today)
    .reduce((sum, day) => sum + day.sessions, 0);
}

/** 指定した日の休憩時間の合計（秒）を返す。記録がなければ0 */
export function todayBreakSeconds(history: HistoryDay[], date: Date): number {
  const today = toDateString(date);
  return history.find((day) => day.date === today)?.breakSeconds ?? 0;
}

/** 今月1日から指定した日までの休憩時間の合計（秒）を返す。先月と未来日の記録は含めない */
export function monthlyBreakSeconds(history: HistoryDay[], date: Date): number {
  const today = toDateString(date);
  const monthStart = `${today.slice(0, 7)}-01`;
  return history
    .filter((day) => day.date >= monthStart && day.date <= today)
    .reduce((sum, day) => sum + day.breakSeconds, 0);
}

/** 今月1日から指定した日までの休憩回数の合計を返す。先月と未来日の記録は含めない */
export function monthlyBreakSessions(history: HistoryDay[], date: Date): number {
  const today = toDateString(date);
  const monthStart = `${today.slice(0, 7)}-01`;
  return history
    .filter((day) => day.date >= monthStart && day.date <= today)
    .reduce((sum, day) => sum + day.breakSessions, 0);
}

/**
 * 保持している履歴（過去31日分）の休憩セッション1回あたりの平均時間（秒）を返す。
 * 表示が分単位のため分で四捨五入する。休憩記録がなければ0。未来日の記録は含めない。
 */
export function averageBreakSeconds(history: HistoryDay[], date: Date): number {
  const today = toDateString(date);
  let totalSeconds = 0;
  let totalSessions = 0;
  for (const day of history) {
    // 休憩回数が0の日は、回数を記録していなかった旧スキーマの移行データであり得るため、
    // 時間だけを合計に入れると平均が歪む。回数がある日だけを対象にする
    if (day.date > today || day.breakSessions === 0) {
      continue;
    }
    totalSeconds += day.breakSeconds;
    totalSessions += day.breakSessions;
  }
  if (totalSessions === 0) {
    return 0;
  }
  return Math.round(totalSeconds / 60 / totalSessions) * 60;
}

/** 保持している履歴から曜日別の集中時間合計（秒、日曜始まりの7要素）を返す。未来日は含めない */
export function weekdayFocusSeconds(history: HistoryDay[], date: Date): number[] {
  const today = toDateString(date);
  const totals = [0, 0, 0, 0, 0, 0, 0];
  for (const day of history) {
    if (day.date > today) {
      continue;
    }
    const [year, month, dayOfMonth] = day.date.split('-').map(Number);
    const weekday = new Date(year, month - 1, dayOfMonth, 12).getDay();
    totals[weekday] += day.focusSeconds;
  }
  return totals;
}

/** CSVのヘッダー行 */
const HISTORY_CSV_HEADER =
  '日付,セッション数,集中時間（秒）,集中時間（分）,休憩時間（秒）,休憩時間（分）';

/**
 * 日別履歴をCSV文字列にする。日付の古い順に並べ、集中時間（分）は小数第2位まで。
 * Excelで文字化けしないようUTF-8 BOM付き・CRLF改行にする。履歴が空ならヘッダーのみ。
 * 値は日付と数値のみで、カンマ・引用符・改行を含み得ないためエスケープは不要。
 */
export function historyToCsv(history: HistoryDay[]): string {
  const rows = [...history]
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .map((day) => {
      const focusMinutes = Math.round((day.focusSeconds / 60) * 100) / 100;
      const breakMinutes = Math.round((day.breakSeconds / 60) * 100) / 100;
      return `${day.date},${day.sessions},${day.focusSeconds},${focusMinutes},${day.breakSeconds},${breakMinutes}`;
    });
  return `\uFEFF${[HISTORY_CSV_HEADER, ...rows].join('\r\n')}\r\n`;
}

/** 直近N日分の記録を返す。記録の無い日は0で埋める */
export function lastNDays(history: HistoryDay[], days: number, todayString: string): HistoryDay[] {
  const byDate = new Map(history.map((day) => [day.date, day]));
  const result: HistoryDay[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(todayString, -i);
    const found = byDate.get(date);
    result.push(found ?? { date, sessions: 0, focusSeconds: 0, breakSeconds: 0, breakSessions: 0 });
  }
  return result;
}

/** 集中時間の設定範囲（分）。中央値の分布はこの範囲の分単位で持つ */
export const MAX_FOCUS_MINUTES = 120;

/** 中央値計算用の空の分布（添字が集中時間の分、値がその長さで完了した回数） */
export function emptyFocusSessionMinuteCounts(): number[] {
  return Array.from({ length: MAX_FOCUS_MINUTES + 1 }, () => 0);
}

/** 完了した集中セッションを分布に記録する。範囲外の分は記録しない */
export function recordFocusSessionMinute(counts: number[], minutes: number): number[] {
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > MAX_FOCUS_MINUTES) {
    return counts;
  }
  const next = [...counts];
  next[minutes] += 1;
  return next;
}

/**
 * 分布から集中セッションの中央値（秒）を返す。記録がなければ0。
 * 偶数件では真ん中2件の平均になるため、表示に合わせて分単位で四捨五入する。
 */
export function medianFocusSeconds(counts: number[]): number {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0) {
    return 0;
  }
  const valueAt = (position: number): number => {
    let seen = 0;
    for (let minutes = 0; minutes < counts.length; minutes++) {
      seen += counts[minutes];
      if (position < seen) {
        return minutes;
      }
    }
    return counts.length - 1;
  };
  const lower = valueAt(Math.floor((total - 1) / 2));
  const upper = valueAt(Math.floor(total / 2));
  return Math.round((lower + upper) / 2) * 60;
}
