import { describe, expect, it } from 'vitest';
import {
  HISTORY_RETENTION_DAYS,
  historyToCsv,
  isValidHistory,
  lastNDays,
  recordFocusSession,
  shortDateLabel,
  toDateString,
  weekdayLabel,
  todayFocusSeconds,
  todaySessions,
  weeklyFocusSeconds,
  weeklyDailyAverageFocusSeconds,
  monthlyFocusSeconds,
  monthlySessions,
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
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500 },
    ]);
  });

  it('同じ日の記録があれば回数と時間を加算する', () => {
    const date = new Date(2026, 11, 13, 15, 0);
    const history = [{ date: '2026-12-13', sessions: 1, focusSeconds: 1500 }];
    expect(recordFocusSession(history, date, 1500)).toEqual([
      { date: '2026-12-13', sessions: 2, focusSeconds: 3000 },
    ]);
  });

  it('日をまたぐと新しい日の記録になる', () => {
    const date = new Date(2026, 11, 14, 10, 0);
    const history = [{ date: '2026-12-13', sessions: 2, focusSeconds: 3000 }];
    expect(recordFocusSession(history, date, 1500)).toEqual([
      { date: '2026-12-13', sessions: 2, focusSeconds: 3000 },
      { date: '2026-12-14', sessions: 1, focusSeconds: 1500 },
    ]);
  });

  it('31日より古い記録は残さない', () => {
    const date = new Date(2026, 11, 31, 10, 0);
    const history = [
      { date: '2026-11-30', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-01', sessions: 1, focusSeconds: 1500 },
    ];
    const result = recordFocusSession(history, date, 1500);
    // 31日ある月の初日は月末でも残り、それより前は残らない
    expect(result.map((d) => d.date)).toEqual(['2026-12-01', '2026-12-31']);
  });

  it('元の配列を変更しない', () => {
    const date = new Date(2026, 11, 13, 10, 0);
    const history = [{ date: '2026-12-13', sessions: 1, focusSeconds: 1500 }];
    recordFocusSession(history, date, 1500);
    expect(history).toEqual([{ date: '2026-12-13', sessions: 1, focusSeconds: 1500 }]);
  });

  it('違う日は新しい記録を追加し、日付順に並べる', () => {
    const history: HistoryDay[] = [{ date: '2026-12-12', sessions: 1, focusSeconds: 1500 }];
    expect(recordFocusSession(history, new Date(2026, 11, 10, 10, 0), 1500)).toEqual([
      { date: '2026-12-10', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500 },
    ]);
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

describe('todayFocusSeconds', () => {
  it('今日の記録があればその集中時間を返す', () => {
    const history = [
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-13', sessions: 2, focusSeconds: 3000 },
    ];
    expect(todayFocusSeconds(history, new Date(2026, 11, 13, 18, 0))).toBe(3000);
  });

  it('今日の記録がなければ0を返す', () => {
    const history = [{ date: '2026-12-12', sessions: 1, focusSeconds: 1500 }];
    expect(todayFocusSeconds(history, new Date(2026, 11, 13, 18, 0))).toBe(0);
  });

  it('空の履歴は0を返す', () => {
    expect(todayFocusSeconds([], new Date(2026, 11, 13))).toBe(0);
  });
});

describe('weeklyFocusSeconds', () => {
  it('今日を含む過去7日分の集中時間を合計する', () => {
    const history = [
      { date: '2026-12-07', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000 },
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500 },
    ];
    expect(weeklyFocusSeconds(history, new Date(2026, 11, 13, 18, 0))).toBe(6000);
  });

  it('7日より前の記録と未来日の記録は合計に含めない', () => {
    const history = [
      { date: '2026-12-06', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-14', sessions: 1, focusSeconds: 1500 },
    ];
    expect(weeklyFocusSeconds(history, new Date(2026, 11, 13, 18, 0))).toBe(1500);
  });

  it('対象期間に記録がなければ0を返す', () => {
    const history = [{ date: '2026-12-01', sessions: 1, focusSeconds: 1500 }];
    expect(weeklyFocusSeconds(history, new Date(2026, 11, 13))).toBe(0);
    expect(weeklyFocusSeconds([], new Date(2026, 11, 13))).toBe(0);
  });
});

describe('isValidHistory', () => {
  it('正しい履歴は真', () => {
    expect(isValidHistory([{ date: '2026-12-13', sessions: 2, focusSeconds: 3000 }])).toBe(true);
    expect(isValidHistory([])).toBe(true);
  });

  it('日付の形式が違うものは偽', () => {
    expect(isValidHistory([{ date: '2026/12/13', sessions: 1, focusSeconds: 60 }])).toBe(false);
  });

  it('負の数は偽', () => {
    expect(isValidHistory([{ date: '2026-12-13', sessions: -1, focusSeconds: 60 }])).toBe(false);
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
      { date: '2026-12-01', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000 },
      { date: '2026-12-23', sessions: 1, focusSeconds: 1500 },
    ];
    expect(monthlyFocusSeconds(history, new Date(2026, 11, 23, 18, 0))).toBe(6000);
  });

  it('先月と未来日（今月の今日より後）の記録は合計に含めない', () => {
    const history = [
      { date: '2026-11-30', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-23', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-24', sessions: 1, focusSeconds: 1500 },
      { date: '2027-01-01', sessions: 1, focusSeconds: 1500 },
    ];
    expect(monthlyFocusSeconds(history, new Date(2026, 11, 23, 18, 0))).toBe(1500);
  });

  it('今月の記録がなければ0を返す', () => {
    const history = [{ date: '2026-11-30', sessions: 1, focusSeconds: 1500 }];
    expect(monthlyFocusSeconds(history, new Date(2026, 11, 23))).toBe(0);
    expect(monthlyFocusSeconds([], new Date(2026, 11, 23))).toBe(0);
  });
});

describe('monthlySessions', () => {
  it('今月1日から今日までのセッション数を合計する', () => {
    const history = [
      { date: '2026-12-01', sessions: 3, focusSeconds: 4500 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000 },
      { date: '2026-12-23', sessions: 4, focusSeconds: 6000 },
    ];
    expect(monthlySessions(history, new Date(2026, 11, 23, 18, 0))).toBe(9);
  });

  it('先月と未来日（今月の今日より後）の記録は合計に含めない', () => {
    const history = [
      { date: '2026-11-30', sessions: 5, focusSeconds: 7500 },
      { date: '2026-12-23', sessions: 2, focusSeconds: 3000 },
      { date: '2026-12-24', sessions: 6, focusSeconds: 9000 },
      { date: '2027-01-01', sessions: 7, focusSeconds: 10500 },
    ];
    expect(monthlySessions(history, new Date(2026, 11, 23, 18, 0))).toBe(2);
  });

  it('今月の記録がなければ0を返す', () => {
    const history = [{ date: '2026-11-30', sessions: 5, focusSeconds: 7500 }];
    expect(monthlySessions(history, new Date(2026, 11, 23))).toBe(0);
    expect(monthlySessions([], new Date(2026, 11, 23))).toBe(0);
  });
});

describe('historyToCsv', () => {
  it('日付の古い順に、BOM付きCSVで出す', () => {
    const csv = historyToCsv([
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000 },
    ]);
    expect(csv).toBe(
      '\uFEFF日付,セッション数,集中時間（秒）,集中時間（分）\r\n' +
        '2026-12-10,2,3000,50\r\n' +
        '2026-12-12,1,1500,25\r\n',
    );
  });

  it('集中時間（分）は小数第2位までで出す', () => {
    expect(historyToCsv([{ date: '2026-12-12', sessions: 1, focusSeconds: 90 }])).toContain(
      '2026-12-12,1,90,1.5\r\n',
    );
    expect(historyToCsv([{ date: '2026-12-12', sessions: 1, focusSeconds: 100 }])).toContain(
      '2026-12-12,1,100,1.67\r\n',
    );
  });

  it('履歴が空ならヘッダーのみになる', () => {
    expect(historyToCsv([])).toBe('\uFEFF日付,セッション数,集中時間（秒）,集中時間（分）\r\n');
  });

  it('元の配列の並びを変更しない', () => {
    const history: HistoryDay[] = [
      { date: '2026-12-12', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000 },
    ];
    historyToCsv(history);
    expect(history.map((d) => d.date)).toEqual(['2026-12-12', '2026-12-10']);
  });
});

describe('todaySessions', () => {
  it('今日の完了セッション数を返す', () => {
    const history = [
      { date: '2026-12-12', sessions: 3, focusSeconds: 4500 },
      { date: '2026-12-13', sessions: 2, focusSeconds: 3000 },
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
      { date: '2026-12-10', sessions: 2, focusSeconds: 3000 },
      { date: '2026-12-13', sessions: 1, focusSeconds: 1500 },
    ];
    // 合計4500秒 / 7 = 642.857... -> 643秒に四捨五入
    expect(weeklyDailyAverageFocusSeconds(history, new Date(2026, 11, 13, 18, 0))).toBe(643);
  });
  it('7日より前と未来日の記録は含めず、記録がなければ0', () => {
    const history = [
      { date: '2026-12-06', sessions: 1, focusSeconds: 1500 },
      { date: '2026-12-14', sessions: 1, focusSeconds: 1500 },
    ];
    expect(weeklyDailyAverageFocusSeconds(history, new Date(2026, 11, 13))).toBe(0);
    expect(weeklyDailyAverageFocusSeconds([], new Date(2026, 11, 13))).toBe(0);
  });
});
