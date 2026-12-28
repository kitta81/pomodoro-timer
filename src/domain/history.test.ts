import { describe, expect, it } from 'vitest';
import {
  HISTORY_RETENTION_DAYS,
  historyToCsv,
  isValidHistory,
  lastNDays,
  recordFocusSession,
  shortDateLabel,
  toDateString,
  weekdayFocusSeconds,
  weekdayLabel,
  todayFocusSeconds,
  todaySessions,
  weeklyFocusSeconds,
  weeklyDailyAverageFocusSeconds,
  monthlyFocusSeconds,
  monthlySessions,
  migrateLegacyHistory,
  monthlyBreakSeconds,
  monthlyBreakSessions,
  todayBreakSeconds,
  recordBreakSession,
  weeklyBreakSessions,
  weeklyBreakSeconds,
  emptyFocusSessionMinuteCounts,
  recordFocusSessionMinute,
  medianFocusSeconds,
  weeklyFocusChangePercent,
  averageBreakSeconds,
  type HistoryDay,
} from './history';

describe('toDateString', () => {
  it('ローカルの日付を YYYY-MM-DD にする', () => {
    expect(toDateString(new Date(2026, 11, 13, 9, 30))).toBe('2026-12-13');
  });

  it('月日をゼロ埋めする', () => {
    expect(toDateString(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('shortDateLabel', () => {
  it('YYYY-MM-DD を M/D にする', () => {
    expect(shortDateLabel('2026-12-12')).toBe('12/12');
    expect(shortDateLabel('2026-01-05')).toBe('1/5');
  });
});

describe('weekdayLabel', () => {
  it('YYYY-MM-DD の曜日を英語3文字で返す', () => {
    // 2026-12-06 は日曜、2026-12-12 は土曜
    expect(weekdayLabel('2026-12-06')).toBe('Sun');
    expect(weekdayLabel('2026-12-07')).toBe('Mon');
    expect(weekdayLabel('2026-12-08')).toBe('Tue');
    expect(weekdayLabel('2026-12-09')).toBe('Wed');
    expect(weekdayLabel('2026-12-10')).toBe('Thu');
    expect(weekdayLabel('2026-12-11')).toBe('Fri');
    expect(weekdayLabel('2026-12-12')).toBe('Sat');
  });
});

describe('recordFocusSession', () => {
  it('空の履歴に今日の記録を追加する', () => {
    const date = new Date(2026, 11, 13, 10, 0);
    expect(recordFocusSession([], date, 1500)).toEqual([
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ]);
  });

  it('同じ日の記録があれば回数と時間を加算する', () => {
    const date = new Date(2026, 11, 13, 15, 0);
    const history = [
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(recordFocusSession(history, date, 1500)).toEqual([
      { date: '2026-12-13', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
    ]);
  });

  it('日をまたぐと新しい日の記録になる', () => {
    const date = new Date(2026, 11, 14, 10, 0);
    const history = [
      { date: '2026-12-13', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(recordFocusSession(history, date, 1500)).toEqual([
      { date: '2026-12-13', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-14', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ]);
  });

  it('31日より古い記録は残さない', () => {
    const date = new Date(2026, 11, 31, 10, 0);
    const history = [
      { date: '2026-11-30', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-01', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    const result = recordFocusSession(history, date, 1500);
    // 31日ある月の初日は月末でも残り、それより前は残らない
    expect(result.map((d) => d.date)).toEqual(['2026-12-01', '2026-12-31']);
  });

  it('元の配列を変更しない', () => {
    const date = new Date(2026, 11, 13, 10, 0);
    const history = [
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    recordFocusSession(history, date, 1500);
    expect(history).toEqual([
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ]);
  });

  it('違う日は新しい記録を追加し、日付順に並べる', () => {
    const history: HistoryDay[] = [
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(recordFocusSession(history, new Date(2026, 11, 10, 10, 0), 1500)).toEqual([
      { date: '2026-12-10', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ]);
  });
});

describe('lastNDays', () => {
  it('直近N日分を返し、記録の無い日は0で埋める', () => {
    const history: HistoryDay[] = [
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(lastNDays(history, 7, '2026-12-12')).toEqual([
      { date: '2026-12-06', sessions: 0, focusSeconds: 0, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-07', sessions: 0, focusSeconds: 0, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-08', sessions: 0, focusSeconds: 0, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-09', sessions: 0, focusSeconds: 0, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-11', sessions: 0, focusSeconds: 0, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ]);
  });

  it('履歴が空でもN日分の0を返す', () => {
    expect(lastNDays([], 7, '2026-12-12')).toHaveLength(7);
    expect(lastNDays([], 7, '2026-12-12')[6]).toEqual({
      date: '2026-12-12',
      sessions: 0,
      focusSeconds: 0,
      breakSeconds: 0,
      breakSessions: 0,
    });
  });
});

describe('todayFocusSeconds', () => {
  it('今日の記録があればその集中時間を返す', () => {
    const history = [
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-13', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(todayFocusSeconds(history, new Date(2026, 11, 13, 18, 0))).toBe(3000);
  });

  it('今日の記録がなければ0を返す', () => {
    const history = [
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(todayFocusSeconds(history, new Date(2026, 11, 13, 18, 0))).toBe(0);
  });

  it('空の履歴は0を返す', () => {
    expect(todayFocusSeconds([], new Date(2026, 11, 13))).toBe(0);
  });
});

describe('weeklyFocusSeconds', () => {
  it('今日を含む過去7日分の集中時間を合計する', () => {
    const history = [
      { date: '2026-12-07', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(weeklyFocusSeconds(history, new Date(2026, 11, 13, 18, 0))).toBe(6000);
  });

  it('7日より前の記録と未来日の記録は合計に含めない', () => {
    const history = [
      { date: '2026-12-06', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-14', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(weeklyFocusSeconds(history, new Date(2026, 11, 13, 18, 0))).toBe(1500);
  });

  it('対象期間に記録がなければ0を返す', () => {
    const history = [
      { date: '2026-12-01', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(weeklyFocusSeconds(history, new Date(2026, 11, 13))).toBe(0);
    expect(weeklyFocusSeconds([], new Date(2026, 11, 13))).toBe(0);
  });
});

describe('isValidHistory', () => {
  it('正しい履歴は真', () => {
    expect(
      isValidHistory([
        { date: '2026-12-13', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
      ]),
    ).toBe(true);
    expect(isValidHistory([])).toBe(true);
  });

  it('日付の形式が違うものは偽', () => {
    expect(
      isValidHistory([
        { date: '2026/12/13', sessions: 1, focusSeconds: 60, breakSeconds: 0, breakSessions: 0 },
      ]),
    ).toBe(false);
  });

  it('負の数は偽', () => {
    expect(
      isValidHistory([
        { date: '2026-12-13', sessions: -1, focusSeconds: 60, breakSeconds: 0, breakSessions: 0 },
      ]),
    ).toBe(false);
    expect(isValidHistory([{ date: '2026-12-13', sessions: 1, focusSeconds: -5 }])).toBe(false);
  });

  it('配列でないものは偽', () => {
    expect(isValidHistory(null)).toBe(false);
    expect(isValidHistory('2026-12-13')).toBe(false);
  });
});

describe('HISTORY_RETENTION_DAYS', () => {
  it('31日分を保持する', () => {
    expect(HISTORY_RETENTION_DAYS).toBe(31);
  });
});

describe('monthlyFocusSeconds', () => {
  it('今月1日から今日までの集中時間を合計する', () => {
    const history = [
      { date: '2026-12-01', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-23', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(monthlyFocusSeconds(history, new Date(2026, 11, 23, 18, 0))).toBe(6000);
  });

  it('先月と未来日（今月の今日より後）の記録は合計に含めない', () => {
    const history = [
      { date: '2026-11-30', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-23', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-24', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2027-01-01', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(monthlyFocusSeconds(history, new Date(2026, 11, 23, 18, 0))).toBe(1500);
  });

  it('今月の記録がなければ0を返す', () => {
    const history = [
      { date: '2026-11-30', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(monthlyFocusSeconds(history, new Date(2026, 11, 23))).toBe(0);
    expect(monthlyFocusSeconds([], new Date(2026, 11, 23))).toBe(0);
  });
});

describe('monthlySessions', () => {
  it('今月1日から今日までのセッション数を合計する', () => {
    const history = [
      { date: '2026-12-01', sessions: 3, focusSeconds: 4500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-23', sessions: 4, focusSeconds: 6000, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(monthlySessions(history, new Date(2026, 11, 23, 18, 0))).toBe(9);
  });

  it('先月と未来日（今月の今日より後）の記録は合計に含めない', () => {
    const history = [
      { date: '2026-11-30', sessions: 5, focusSeconds: 7500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-23', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-24', sessions: 6, focusSeconds: 9000, breakSeconds: 0, breakSessions: 0 },
      { date: '2027-01-01', sessions: 7, focusSeconds: 10500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(monthlySessions(history, new Date(2026, 11, 23, 18, 0))).toBe(2);
  });

  it('今月の記録がなければ0を返す', () => {
    const history = [
      { date: '2026-11-30', sessions: 5, focusSeconds: 7500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(monthlySessions(history, new Date(2026, 11, 23))).toBe(0);
    expect(monthlySessions([], new Date(2026, 11, 23))).toBe(0);
  });
});

describe('historyToCsv', () => {
  it('日付の古い順に、BOM付きCSVで出す', () => {
    const csv = historyToCsv([
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
    ]);
    expect(csv).toBe(
      '\uFEFF日付,セッション数,集中時間（秒）,集中時間（分）,休憩時間（秒）,休憩時間（分）\r\n' +
        '2026-12-10,2,3000,50,0,0\r\n' +
        '2026-12-12,1,1500,25,0,0\r\n',
    );
  });

  it('集中時間（分）は小数第2位までで出す', () => {
    expect(
      historyToCsv([
        { date: '2026-12-12', sessions: 1, focusSeconds: 90, breakSeconds: 0, breakSessions: 0 },
      ]),
    ).toContain('2026-12-12,1,90,1.5,0,0\r\n');
    expect(
      historyToCsv([
        { date: '2026-12-12', sessions: 1, focusSeconds: 100, breakSeconds: 0, breakSessions: 0 },
      ]),
    ).toContain('2026-12-12,1,100,1.67,0,0\r\n');
  });

  it('履歴が空ならヘッダーのみになる', () => {
    expect(historyToCsv([])).toBe(
      '\uFEFF日付,セッション数,集中時間（秒）,集中時間（分）,休憩時間（秒）,休憩時間（分）\r\n',
    );
  });

  it('元の配列の並びを変更しない', () => {
    const history: HistoryDay[] = [
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
    ];
    historyToCsv(history);
    expect(history.map((d) => d.date)).toEqual(['2026-12-12', '2026-12-10']);
  });
});

describe('todaySessions', () => {
  it('今日の完了セッション数を返す', () => {
    const history = [
      { date: '2026-12-12', sessions: 3, focusSeconds: 4500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-13', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(todaySessions(history, new Date(2026, 11, 13, 10, 0))).toBe(2);
  });

  it('今日の記録がなければ0を返す', () => {
    expect(todaySessions([], new Date(2026, 11, 13))).toBe(0);
  });
});

describe('weeklyDailyAverageFocusSeconds', () => {
  it('今日を含む過去7日分の合計を7で割る（記録のない日も0として含める）', () => {
    const history = [
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    // 合計4500秒 / 7 = 642.857... -> 643秒に四捨五入
    expect(weeklyDailyAverageFocusSeconds(history, new Date(2026, 11, 13, 18, 0))).toBe(643);
  });
  it('7日より前と未来日の記録は含めず、記録がなければ0', () => {
    const history = [
      { date: '2026-12-06', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-14', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(weeklyDailyAverageFocusSeconds(history, new Date(2026, 11, 13))).toBe(0);
    expect(weeklyDailyAverageFocusSeconds([], new Date(2026, 11, 13))).toBe(0);
  });
});

describe('recordBreakSession', () => {
  it('空の履歴に今日の休憩記録を追加する', () => {
    expect(recordBreakSession([], new Date(2026, 11, 13, 10, 0), 300)).toEqual([
      { date: '2026-12-13', sessions: 0, focusSeconds: 0, breakSeconds: 300, breakSessions: 1 },
    ]);
  });
  it('同じ日の記録があれば休憩時間と休憩回数を加算する', () => {
    const history = [
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
    ];
    expect(recordBreakSession(history, new Date(2026, 11, 13, 15, 0), 900)).toEqual([
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 1200, breakSessions: 2 },
    ]);
  });
  it('31日より古い記録は残さない', () => {
    const history = [
      { date: '2026-11-30', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
    ];
    expect(
      recordBreakSession(history, new Date(2026, 11, 31, 10, 0), 300).map((d) => d.date),
    ).toEqual(['2026-12-31']);
  });
});

describe('monthlyBreakSeconds', () => {
  it('今月1日から今日までの休憩時間を合計する', () => {
    const history = [
      { date: '2026-12-01', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
      { date: '2026-12-23', sessions: 1, focusSeconds: 1500, breakSeconds: 900, breakSessions: 3 },
    ];
    expect(monthlyBreakSeconds(history, new Date(2026, 11, 23, 18, 0))).toBe(1200);
  });
  it('先月と未来日の記録は含めず、記録がなければ0', () => {
    const history = [
      { date: '2026-11-30', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
      { date: '2026-12-24', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
    ];
    expect(monthlyBreakSeconds(history, new Date(2026, 11, 23))).toBe(0);
    expect(monthlyBreakSeconds([], new Date(2026, 11, 23))).toBe(0);
  });
});

describe('monthlyBreakSessions', () => {
  it('今月1日から今日までの休憩回数を合計する', () => {
    const history = [
      { date: '2026-12-01', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
      { date: '2026-12-23', sessions: 1, focusSeconds: 1500, breakSeconds: 900, breakSessions: 3 },
    ];
    expect(monthlyBreakSessions(history, new Date(2026, 11, 23, 18, 0))).toBe(4);
  });
  it('先月と未来日の記録は含めず、記録がなければ0', () => {
    const history = [
      { date: '2026-11-30', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
      { date: '2026-12-24', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
    ];
    expect(monthlyBreakSessions(history, new Date(2026, 11, 23))).toBe(0);
    expect(monthlyBreakSessions([], new Date(2026, 11, 23))).toBe(0);
  });
});

describe('migrateLegacyHistory', () => {
  it('休憩時間のない旧形式に0を補う', () => {
    expect(migrateLegacyHistory([{ date: '2026-12-12', sessions: 2, focusSeconds: 3000 }])).toEqual(
      [{ date: '2026-12-12', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 }],
    );
  });
  it('休憩時間があれば保つ', () => {
    expect(
      migrateLegacyHistory([
        { date: '2026-12-12', sessions: 2, focusSeconds: 3000, breakSeconds: 600 },
      ]),
    ).toEqual([
      { date: '2026-12-12', sessions: 2, focusSeconds: 3000, breakSeconds: 600, breakSessions: 0 },
    ]);
  });
  it('不正な休憩時間は0に補う', () => {
    expect(
      migrateLegacyHistory([
        { date: '2026-12-12', sessions: 2, focusSeconds: 3000, breakSeconds: -1 },
      ]),
    ).toEqual([
      { date: '2026-12-12', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
    ]);
  });
  it('配列でない・要素が不正なものはnull', () => {
    expect(migrateLegacyHistory(null)).toBeNull();
    expect(migrateLegacyHistory([null])).toBeNull();
    expect(
      migrateLegacyHistory([{ date: '2026/12/12', sessions: 2, focusSeconds: 3000 }]),
    ).toBeNull();
    expect(
      migrateLegacyHistory([{ date: '2026-12-12', sessions: -1, focusSeconds: 3000 }]),
    ).toBeNull();
    expect(
      migrateLegacyHistory([{ date: '2026-12-12', sessions: 2, focusSeconds: -1 }]),
    ).toBeNull();
    expect(migrateLegacyHistory([{ date: 20261212, sessions: 2, focusSeconds: 3000 }])).toBeNull();
    expect(isValidHistory([null])).toBe(false);
    expect(
      isValidHistory([
        { date: 20261212, sessions: 1, focusSeconds: 60, breakSeconds: 0, breakSessions: 0 },
      ]),
    ).toBe(false);
    expect(
      isValidHistory([
        { date: '2026-12-13', sessions: 1.5, focusSeconds: 60, breakSeconds: 0, breakSessions: 0 },
      ]),
    ).toBe(false);
  });
});

describe('weekdayFocusSeconds', () => {
  it('曜日ごとに集中時間を合計する（日曜始まり）', () => {
    // 2026-12-06 Sun, 12-07 Mon, 12-13 Sun, 12-12 Sat
    const history = [
      { date: '2026-12-06', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-07', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-12', sessions: 1, focusSeconds: 600, breakSeconds: 0, breakSessions: 0 },
      { date: '2026-12-13', sessions: 1, focusSeconds: 900, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(weekdayFocusSeconds(history, new Date(2026, 11, 13, 18, 0))).toEqual([
      2400, 3000, 0, 0, 0, 0, 600,
    ]);
  });
  it('未来日の記録は含めず、記録がなければ全て0', () => {
    const history = [
      { date: '2026-12-14', sessions: 1, focusSeconds: 1500, breakSeconds: 0, breakSessions: 0 },
    ];
    expect(weekdayFocusSeconds(history, new Date(2026, 11, 13))).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(weekdayFocusSeconds([], new Date(2026, 11, 13))).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });
});

describe('weeklyBreakSessions', () => {
  it('今日を含む過去7日分の休憩回数を合計する', () => {
    const history = [
      { date: '2026-12-07', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000, breakSeconds: 600, breakSessions: 2 },
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 900, breakSessions: 3 },
    ];
    expect(weeklyBreakSessions(history, new Date(2026, 11, 13, 18, 0))).toBe(6);
  });

  it('7日より前の記録と未来日の記録は合計に含めない', () => {
    const history = [
      { date: '2026-12-06', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 5 },
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
      { date: '2026-12-14', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 7 },
    ];
    expect(weeklyBreakSessions(history, new Date(2026, 11, 13, 18, 0))).toBe(1);
    expect(weeklyBreakSessions([], new Date(2026, 11, 13))).toBe(0);
  });

  it('休憩の完了を記録すると当日の休憩回数が増える', () => {
    const history = [
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
    ];
    expect(recordBreakSession(history, new Date(2026, 11, 13, 10, 0), 300)).toEqual([
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 600, breakSessions: 2 },
    ]);
    expect(recordBreakSession([], new Date(2026, 11, 13, 10, 0), 300)).toEqual([
      { date: '2026-12-13', sessions: 0, focusSeconds: 0, breakSeconds: 300, breakSessions: 1 },
    ]);
  });
});

describe('weeklyBreakSeconds', () => {
  it('今日を含む過去7日分の休憩時間を合計する', () => {
    const history = [
      { date: '2026-12-07', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000, breakSeconds: 600, breakSessions: 2 },
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 900, breakSessions: 3 },
    ];
    expect(weeklyBreakSeconds(history, new Date(2026, 11, 13, 18, 0))).toBe(1800);
  });

  it('7日より前の記録と未来日の記録は合計に含めない', () => {
    const history = [
      { date: '2026-12-06', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 5 },
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
      { date: '2026-12-14', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 7 },
    ];
    expect(weeklyBreakSeconds(history, new Date(2026, 11, 13, 18, 0))).toBe(300);
    expect(weeklyBreakSeconds([], new Date(2026, 11, 13))).toBe(0);
  });
});

describe('集中セッションの中央値', () => {
  it('記録がなければ0秒を返す', () => {
    expect(medianFocusSeconds(emptyFocusSessionMinuteCounts())).toBe(0);
  });

  it('奇数件では真ん中の長さを返す', () => {
    let counts = emptyFocusSessionMinuteCounts();
    counts = recordFocusSessionMinute(counts, 15);
    counts = recordFocusSessionMinute(counts, 25);
    counts = recordFocusSessionMinute(counts, 25);
    counts = recordFocusSessionMinute(counts, 50);
    counts = recordFocusSessionMinute(counts, 10);
    expect(medianFocusSeconds(counts)).toBe(25 * 60);
  });

  it('偶数件では真ん中2件の平均を分単位で四捨五入して返す', () => {
    let counts = emptyFocusSessionMinuteCounts();
    counts = recordFocusSessionMinute(counts, 25);
    counts = recordFocusSessionMinute(counts, 26);
    // (25+26)/2=25.5分 → 26分
    expect(medianFocusSeconds(counts)).toBe(26 * 60);
  });

  it('範囲外の分は記録しない', () => {
    const counts = emptyFocusSessionMinuteCounts();
    expect(recordFocusSessionMinute(counts, 0)).toEqual(counts);
    expect(recordFocusSessionMinute(counts, 121)).toEqual(counts);
  });
});

describe('weeklyFocusChangePercent', () => {
  const day = (date: string, focusSeconds: number): HistoryDay => ({
    date,
    sessions: 1,
    focusSeconds,
    breakSeconds: 0,
    breakSessions: 0,
  });
  // 今日は2026-12-27。直近7日は12/21〜12/27、その前7日は12/14〜12/20
  const today = new Date(2026, 11, 27);

  it('直近7日が前の7日より多いとき増加率を返す', () => {
    const history = [day('2026-12-20', 6000), day('2026-12-27', 7200)];
    expect(weeklyFocusChangePercent(history, today)).toBe(20);
  });

  it('直近7日が前の7日より少ないとき負の増減率を返す', () => {
    const history = [day('2026-12-14', 6000), day('2026-12-21', 4500)];
    expect(weeklyFocusChangePercent(history, today)).toBe(-25);
  });

  it('両期間とも記録がなければ0を返す', () => {
    expect(weeklyFocusChangePercent([], today)).toBe(0);
  });

  it('前の7日が0で直近に記録があるときはnullを返す', () => {
    expect(weeklyFocusChangePercent([day('2026-12-27', 1500)], today)).toBeNull();
  });

  it('14日前と未来日の記録は含めない', () => {
    const history = [
      day('2026-12-13', 99999),
      day('2026-12-28', 99999),
      day('2026-12-20', 6000),
      day('2026-12-27', 6000),
    ];
    expect(weeklyFocusChangePercent(history, today)).toBe(0);
  });
});

describe('averageBreakSeconds', () => {
  const day = (date: string, breakSeconds: number, breakSessions: number): HistoryDay => ({
    date,
    sessions: 0,
    focusSeconds: 0,
    breakSeconds,
    breakSessions,
  });
  const today = new Date(2026, 11, 27);

  it('保持している履歴の休憩時間合計を休憩回数で割った平均を返す', () => {
    const history = [day('2026-12-26', 5 * 60, 1), day('2026-12-27', 15 * 60, 1)];
    expect(averageBreakSeconds(history, today)).toBe(10 * 60);
  });

  it('平均は分単位で四捨五入する', () => {
    const history = [day('2026-12-27', 11 * 60, 2)];
    // 5.5分 → 6分
    expect(averageBreakSeconds(history, today)).toBe(6 * 60);
  });

  it('休憩記録がなければ0を返す', () => {
    expect(averageBreakSeconds([], today)).toBe(0);
    expect(averageBreakSeconds([day('2026-12-27', 600, 0)], today)).toBe(0);
  });

  it('休憩回数が0の旧スキーマ移行データは平均計算から除外する', () => {
    const history = [day('2026-12-26', 600, 0), day('2026-12-27', 300, 1)];
    expect(averageBreakSeconds(history, today)).toBe(5 * 60);
  });

  it('未来日の記録は含めない', () => {
    const history = [day('2026-12-27', 5 * 60, 1), day('2026-12-28', 60 * 60, 1)];
    expect(averageBreakSeconds(history, today)).toBe(5 * 60);
  });
});

describe('todayBreakSeconds', () => {
  it('今日の休憩時間だけを合計する', () => {
    const history = [
      { date: '2026-12-22', sessions: 1, focusSeconds: 1500, breakSeconds: 300, breakSessions: 1 },
      { date: '2026-12-23', sessions: 2, focusSeconds: 3000, breakSeconds: 900, breakSessions: 2 },
      { date: '2026-12-24', sessions: 1, focusSeconds: 1500, breakSeconds: 600, breakSessions: 1 },
    ];
    expect(todayBreakSeconds(history, new Date(2026, 11, 23, 18, 0))).toBe(900);
    expect(todayBreakSeconds([], new Date(2026, 11, 23))).toBe(0);
  });
});
