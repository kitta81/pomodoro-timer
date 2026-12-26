import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SoundProvider } from '@bruceblay/materia-ui';
import { toDateString } from '../domain/history';
import { STORAGE_KEY } from '../domain/storage';
import { usePomodoro } from './usePomodoro';

function wrapper({ children }: { children: ReactNode }) {
  return <SoundProvider defaultEnabled={false}>{children}</SoundProvider>;
}

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  document.title = 'ポモドーロタイマー';
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('usePomodoro', () => {
  it('初期状態は集中25分・停止中', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    expect(result.current.state.phase).toBe('focus');
    expect(result.current.state.status).toBe('idle');
    expect(result.current.state.remainingSeconds).toBe(25 * 60);
    expect(result.current.duration).toBe(25 * 60);
    expect(result.current.elapsed).toBe(0);
  });

  it('開始すると1秒ずつ減る', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current.state.remainingSeconds).toBe(25 * 60 - 3);
    expect(result.current.elapsed).toBe(3);
  });

  it('一時停止すると減らなくなる', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(2000));
    act(() => result.current.pause());
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.state.remainingSeconds).toBe(25 * 60 - 2);
  });

  it('集中が終わると休憩に移りLimit Breakになる', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.updateSettings({ focusMinutes: 1 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    expect(result.current.state.phase).toBe('shortBreak');
    expect(result.current.state.status).toBe('idle');
    expect(result.current.state.limitBreak).toBe(true);
    expect(result.current.state.totalFocusSessions).toBe(1);
    expect(result.current.state.totalFocusSeconds).toBe(60);
  });

  it('Limit Breakを閉じられる', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.updateSettings({ focusMinutes: 1 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    expect(result.current.state.limitBreak).toBe(true);
    act(() => result.current.dismissLimitBreak());
    expect(result.current.state.limitBreak).toBe(false);
    expect(result.current.state.phase).toBe('shortBreak');
  });

  it('スキップしてもセッション数は増えない', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.start());
    act(() => result.current.skip());
    expect(result.current.state.phase).toBe('shortBreak');
    expect(result.current.state.totalFocusSessions).toBe(0);
    expect(result.current.state.limitBreak).toBe(false);
  });

  it('リセットすると満タンに戻る', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(5000));
    act(() => result.current.reset());
    expect(result.current.state.remainingSeconds).toBe(25 * 60);
    expect(result.current.state.status).toBe('idle');
  });

  it('設定を変えると集中フェーズからやり直しになる', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.updateSettings({ focusMinutes: 15 }));
    expect(result.current.state.remainingSeconds).toBe(15 * 60);
    expect(result.current.settings.focusMinutes).toBe(15);
  });

  it('タブのタイトルに残り時間とフェーズが出る', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    expect(document.title).toBe('25:00 フォーカス - ポモドーロタイマー');
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(1000));
    expect(document.title).toBe('24:59 フォーカス - ポモドーロタイマー');
  });

  it('完了したセッションがlocalStorageに保存される', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.updateSettings({ focusMinutes: 1 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    const raw = window.localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw as string) as {
      totalFocusSessions: number;
      totalFocusSeconds: number;
    };
    expect(parsed.totalFocusSessions).toBe(1);
    expect(parsed.totalFocusSeconds).toBe(60);
  });

  it('サウンド設定を変えてもタイマーはリセットされない', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.state.remainingSeconds).toBe(25 * 60 - 5);
    act(() => result.current.updateSound({ volume: 80 }));
    expect(result.current.sound.volume).toBe(80);
    expect(result.current.state.remainingSeconds).toBe(25 * 60 - 5);
    expect(result.current.state.status).toBe('running');
    expect(result.current.state.phase).toBe('focus');
  });

  it('サウンド設定がlocalStorageに保存される', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.updateSound({ enabled: false, volume: 30 }));
    const raw = window.localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw as string) as {
      version: number;
      sound: { enabled: boolean; volume: number };
    };
    expect(parsed.version).toBe(9);
    expect(parsed.sound).toEqual({ enabled: false, volume: 30 });
  });

  it('保存されたサウンド設定で初期化される', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        settings: {
          focusMinutes: 25,
          shortBreakMinutes: 5,
          longBreakMinutes: 15,
          sessionsBeforeLongBreak: 4,
        },
        sound: { enabled: false, volume: 20 },
        totalFocusSessions: 0,
        totalFocusSeconds: 0,
      }),
    );
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    expect(result.current.sound).toEqual({ enabled: false, volume: 20 });
  });

  it('集中が終わると当日の履歴に記録される', () => {
    vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.updateSettings({ focusMinutes: 1 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    expect(result.current.history).toEqual([
      { date: '2026-12-12', sessions: 1, focusSeconds: 60, breakSeconds: 0, breakSessions: 0 },
    ]);
  });

  it('スキップでは履歴に記録されない', () => {
    vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.start());
    act(() => result.current.skip());
    expect(result.current.history).toEqual([]);
  });

  it('履歴がlocalStorageに保存され、再読み込み後も引き継がれる', () => {
    vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
    const { result, unmount } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.updateSettings({ focusMinutes: 1 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    expect(result.current.history).toHaveLength(1);
    unmount();
    const { result: reloaded } = renderHook(() => usePomodoro(), { wrapper });
    expect(reloaded.current.history).toEqual([
      { date: '2026-12-12', sessions: 1, focusSeconds: 60, breakSeconds: 0, breakSessions: 0 },
    ]);
  });

  it('累計をリセットできる', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.updateSettings({ focusMinutes: 1 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    expect(result.current.state.totalFocusSessions).toBe(1);
    expect(result.current.history).toHaveLength(1);
    act(() => result.current.resetTotals());
    expect(result.current.state.totalFocusSessions).toBe(0);
    expect(result.current.state.totalFocusSeconds).toBe(0);
    expect(result.current.history).toEqual([]);
  });

  it('集中が終わると当日の履歴に記録される', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.updateSettings({ focusMinutes: 1 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    const today = toDateString(new Date());
    expect(result.current.todayFocusSeconds).toBe(60);
    expect(result.current.history).toEqual([
      { date: today, sessions: 1, focusSeconds: 60, breakSeconds: 0, breakSessions: 0 },
    ]);
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = JSON.parse(raw as string) as {
      history: {
        date: string;
        sessions: number;
        focusSeconds: number;
        breakSeconds: number;
        breakSessions: number;
      }[];
    };
    expect(parsed.history).toEqual([
      { date: today, sessions: 1, focusSeconds: 60, breakSeconds: 0, breakSessions: 0 },
    ]);
  });

  it('スキップしても当日の履歴には記録されない', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.start());
    act(() => result.current.skip());
    expect(result.current.todayFocusSeconds).toBe(0);
    expect(result.current.history).toEqual([]);
  });

  it('累計のリセットで当日の履歴も消える', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.updateSettings({ focusMinutes: 1 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    expect(result.current.todayFocusSeconds).toBe(60);
    act(() => result.current.resetTotals());
    expect(result.current.todayFocusSeconds).toBe(0);
    expect(result.current.history).toEqual([]);
  });

  it('保存された当日の履歴で今日の合計が表示される', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 3,
        settings: {
          focusMinutes: 25,
          shortBreakMinutes: 5,
          longBreakMinutes: 15,
          sessionsBeforeLongBreak: 4,
        },
        sound: { enabled: true, volume: 55 },
        history: [{ date: toDateString(new Date()), sessions: 2, focusSeconds: 3000 }],
        totalFocusSessions: 2,
        totalFocusSeconds: 3000,
      }),
    );
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    expect(result.current.todayFocusSeconds).toBe(3000);
  });

  it('保存された履歴で週間合計が表示される', () => {
    vi.setSystemTime(new Date(2026, 11, 13, 18, 0));
    const sixDaysAgo = new Date(2026, 11, 7);
    const sevenDaysAgo = new Date(2026, 11, 6);
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 3,
        settings: {
          focusMinutes: 25,
          shortBreakMinutes: 5,
          longBreakMinutes: 15,
          sessionsBeforeLongBreak: 4,
        },
        sound: { enabled: true, volume: 55 },
        history: [
          { date: toDateString(sevenDaysAgo), sessions: 1, focusSeconds: 1500 },
          { date: toDateString(sixDaysAgo), sessions: 2, focusSeconds: 3000 },
          { date: toDateString(new Date()), sessions: 1, focusSeconds: 1500 },
        ],
        totalFocusSessions: 4,
        totalFocusSeconds: 6000,
      }),
    );
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    expect(result.current.weeklyFocusSeconds).toBe(4500);
    expect(result.current.weeklyDailyAverageFocusSeconds).toBe(643);
    // 2026-12-13は日曜。7日前(12/6 Sun)1500秒+今日(Sun)1500秒、6日前(12/7 Mon)3000秒
    expect(result.current.weekdayFocusSeconds).toEqual([3000, 3000, 0, 0, 0, 0, 0]);
  });
  it('集中が終わると最長集中セッションが記録され、短いセッションでは下がらない', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    expect(result.current.longestFocusSeconds).toBe(0);
    act(() => result.current.updateSettings({ focusMinutes: 2 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(120 * 1000));
    expect(result.current.longestFocusSeconds).toBe(120);
    act(() => result.current.updateSettings({ focusMinutes: 1 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    expect(result.current.longestFocusSeconds).toBe(120);
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = JSON.parse(raw as string) as { longestFocusSeconds: number };
    expect(parsed.longestFocusSeconds).toBe(120);
  });

  it('集中が終わると最短集中セッションが記録され、長いセッションでは上がらず短いセッションで更新される', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    expect(result.current.shortestFocusSeconds).toBe(0);
    act(() => result.current.updateSettings({ focusMinutes: 2 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(120 * 1000));
    expect(result.current.shortestFocusSeconds).toBe(120);
    act(() => result.current.dismissLimitBreak());
    act(() => result.current.skip());
    act(() => result.current.updateSettings({ focusMinutes: 3 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(180 * 1000));
    expect(result.current.shortestFocusSeconds).toBe(120);
    act(() => result.current.dismissLimitBreak());
    act(() => result.current.skip());
    act(() => result.current.updateSettings({ focusMinutes: 1 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    expect(result.current.shortestFocusSeconds).toBe(60);
    // 2分・3分・1分の中央値は2分
    expect(result.current.medianFocusSeconds).toBe(120);
    act(() => result.current.resetTotals());
    expect(result.current.shortestFocusSeconds).toBe(0);
    expect(result.current.medianFocusSeconds).toBe(0);
  });

  it('累計のリセットで最長集中セッションも消える', () => {
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.updateSettings({ focusMinutes: 1 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    expect(result.current.longestFocusSeconds).toBe(60);
    act(() => result.current.resetTotals());
    expect(result.current.longestFocusSeconds).toBe(0);
  });
  it('保存された履歴でセッション回数の月間合計が表示される', () => {
    vi.setSystemTime(new Date(2026, 11, 23, 18, 0));
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 5,
        settings: {
          focusMinutes: 25,
          shortBreakMinutes: 5,
          longBreakMinutes: 15,
          sessionsBeforeLongBreak: 4,
        },
        sound: { enabled: true, volume: 55 },
        dailyGoalSessions: 8,
        history: [
          { date: '2026-11-30', sessions: 5, focusSeconds: 7500 },
          { date: '2026-12-01', sessions: 3, focusSeconds: 4500 },
          { date: '2026-12-23', sessions: 4, focusSeconds: 6000 },
        ],
        totalFocusSessions: 12,
        totalFocusSeconds: 18000,
        longestFocusSeconds: 1500,
      }),
    );
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    expect(result.current.monthlySessions).toBe(7);
  });

  it('休憩が終わると当日の履歴に休憩時間が記録され月間合計に反映される', () => {
    vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.updateSettings({ focusMinutes: 1, shortBreakMinutes: 1 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    expect(result.current.state.phase).toBe('shortBreak');
    act(() => result.current.dismissLimitBreak());
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    expect(result.current.state.phase).toBe('focus');
    expect(result.current.monthlyBreakSeconds).toBe(60);
    expect(result.current.history).toEqual([
      { date: '2026-12-12', sessions: 1, focusSeconds: 60, breakSeconds: 60, breakSessions: 1 },
    ]);
  });

  it('休憩をスキップしても休憩時間は記録されない', () => {
    vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
    const { result } = renderHook(() => usePomodoro(), { wrapper });
    act(() => result.current.updateSettings({ focusMinutes: 1, shortBreakMinutes: 1 }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(60 * 1000));
    act(() => result.current.dismissLimitBreak());
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(10 * 1000));
    act(() => result.current.skip());
    expect(result.current.state.phase).toBe('focus');
    expect(result.current.monthlyBreakSeconds).toBe(0);
    expect(result.current.history).toEqual([
      { date: '2026-12-12', sessions: 1, focusSeconds: 60, breakSeconds: 0, breakSessions: 0 },
    ]);
  });
});
