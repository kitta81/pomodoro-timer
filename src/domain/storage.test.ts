import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_PERSISTED,
  DEFAULT_SOUND,
  loadPersisted,
  savePersisted,
  STORAGE_KEY,
  type PersistedPomodoro,
} from './storage';

const saved: PersistedPomodoro = {
  version: 9,
  dailyGoalSessions: 6,
  settings: {
    focusMinutes: 30,
    shortBreakMinutes: 10,
    longBreakMinutes: 20,
    sessionsBeforeLongBreak: 3,
  },
  sound: {
    enabled: false,
    volume: 80,
  },
  history: [
    { date: '2026-12-12', sessions: 2, focusSeconds: 3000, breakSeconds: 600, breakSessions: 2 },
  ],
  totalFocusSessions: 5,
  totalFocusSeconds: 9000,
  longestFocusSeconds: 1800,
  shortestFocusSeconds: 900,
  focusSessionMinuteCounts: Array.from({ length: 121 }, (_, i) => (i === 25 ? 2 : 0)),
};

/** スキーマ v5 の保存データ（休憩時間なし） */
const savedV5 = {
  ...saved,
  version: 5,
  history: [{ date: '2026-12-12', sessions: 2, focusSeconds: 3000 }],
};

/** 移行後の履歴（休憩時間は0で補われる） */
const migratedHistory = [
  { date: '2026-12-12', sessions: 2, focusSeconds: 3000, breakSeconds: 0, breakSessions: 0 },
];

/** スキーマ v4 の保存データ（最長集中セッションなし） */
const savedV4 = {
  version: 4,
  dailyGoalSessions: 6,
  settings: saved.settings,
  sound: saved.sound,
  history: savedV5.history,
  totalFocusSessions: 5,
  totalFocusSeconds: 9000,
};

/** スキーマ v2 の保存データ（履歴なし） */
const savedV3 = {
  version: 3,
  settings: saved.settings,
  sound: saved.sound,
  history: savedV5.history,
  totalFocusSessions: 5,
  totalFocusSeconds: 9000,
};

const savedV2 = {
  version: 2,
  settings: saved.settings,
  sound: saved.sound,
  totalFocusSessions: 5,
  totalFocusSeconds: 9000,
};

/** スキーマ v1 の保存データ（サウンド設定なし） */
const savedV1 = {
  version: 1,
  settings: saved.settings,
  totalFocusSessions: 5,
  totalFocusSeconds: 9000,
};

beforeEach(() => {
  window.localStorage.clear();
});

describe('savePersisted / loadPersisted', () => {
  it('保存した内容をそのまま読み戻せる', () => {
    savePersisted(saved);
    expect(loadPersisted()).toEqual(saved);
  });

  it('何も保存されていないときは既定値を返す', () => {
    expect(loadPersisted()).toEqual(DEFAULT_PERSISTED);
  });

  it('壊れたJSONのときは既定値を返す', () => {
    window.localStorage.setItem(STORAGE_KEY, '{壊れた');
    expect(loadPersisted()).toEqual(DEFAULT_PERSISTED);
  });

  it('バージョンが違うときは既定値を返す', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, version: 99 }));
    expect(loadPersisted()).toEqual(DEFAULT_PERSISTED);
  });

  it('設定値が範囲外のときは既定の設定を返す', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...saved,
        settings: { ...saved.settings, focusMinutes: 0 },
      }),
    );
    const loaded = loadPersisted();
    expect(loaded.settings).toEqual(DEFAULT_PERSISTED.settings);
    expect(loaded.totalFocusSessions).toBe(5);
  });

  it('累計が負の数のときは0にする', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, totalFocusSessions: -1 }));
    expect(loadPersisted().totalFocusSessions).toBe(0);
  });

  it('v1の保存データはサウンド設定と履歴と目標を既定値で補ってv9へ移行する', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedV1));
    const loaded = loadPersisted();
    expect(loaded.version).toBe(9);
    expect(loaded.settings).toEqual(saved.settings);
    expect(loaded.totalFocusSessions).toBe(5);
    expect(loaded.totalFocusSeconds).toBe(9000);
    expect(loaded.sound).toEqual(DEFAULT_SOUND);
    expect(loaded.history).toEqual([]);
  });

  it('v2の保存データは履歴と目標を既定値で補ってv9へ移行する', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedV2));
    const loaded = loadPersisted();
    expect(loaded.version).toBe(9);
    expect(loaded.settings).toEqual(saved.settings);
    expect(loaded.sound).toEqual(saved.sound);
    expect(loaded.totalFocusSessions).toBe(5);
    expect(loaded.totalFocusSeconds).toBe(9000);
    expect(loaded.history).toEqual([]);
  });

  it('v3の保存データは目標と最長集中セッションを既定値で補ってv9へ移行し、履歴と累計を保つ', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedV3));
    const loaded = loadPersisted();
    expect(loaded.version).toBe(9);
    expect(loaded.dailyGoalSessions).toBe(DEFAULT_PERSISTED.dailyGoalSessions);
    expect(loaded.history).toEqual(migratedHistory);
    expect(loaded.totalFocusSessions).toBe(5);
  });

  it('目標が範囲外のときは既定の目標を返す', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, dailyGoalSessions: 0 }));
    const loaded = loadPersisted();
    expect(loaded.dailyGoalSessions).toBe(DEFAULT_PERSISTED.dailyGoalSessions);
    expect(loaded.totalFocusSessions).toBe(5);
  });

  it('履歴の形式が違うときは空の履歴で読み込む', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...saved,
        history: [{ date: '2026/12/12', sessions: 2, focusSeconds: 3000 }],
      }),
    );
    const loaded = loadPersisted();
    expect(loaded.history).toEqual([]);
    expect(loaded.totalFocusSessions).toBe(5);
  });

  it('v3の履歴が不正なときは空の履歴を返す', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...saved,
        history: [{ date: '2026-12-11', sessions: -1, focusSeconds: 3000 }],
      }),
    );
    const loaded = loadPersisted();
    expect(loaded.history).toEqual([]);
    expect(loaded.totalFocusSessions).toBe(5);
  });

  it('v2のサウンド設定が範囲外のときは既定のサウンド設定を返す', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...saved,
        sound: { enabled: true, volume: 150 },
      }),
    );
    const loaded = loadPersisted();
    expect(loaded.sound).toEqual(DEFAULT_SOUND);
    expect(loaded.totalFocusSessions).toBe(5);
  });

  it('v5の保存データは休憩時間を0で補ってv9へ移行し、設定・履歴・累計・最長を保つ', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedV5));
    const loaded = loadPersisted();
    expect(loaded.version).toBe(9);
    expect(loaded.history).toEqual(migratedHistory);
    expect(loaded.settings).toEqual(saved.settings);
    expect(loaded.dailyGoalSessions).toBe(6);
    expect(loaded.longestFocusSeconds).toBe(1800);
    expect(loaded.totalFocusSessions).toBe(5);
  });

  it('v4の保存データは最長集中セッションを0で補ってv9へ移行し、設定・履歴・累計を保つ', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedV4));
    const loaded = loadPersisted();
    expect(loaded.version).toBe(9);
    expect(loaded.longestFocusSeconds).toBe(0);
    expect(loaded.settings).toEqual(saved.settings);
    expect(loaded.history).toEqual(migratedHistory);
    expect(loaded.totalFocusSessions).toBe(5);
    expect(loaded.dailyGoalSessions).toBe(6);
  });

  it('v4の各項目が不正なときは既定値で補ってv9へ移行する', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 4,
        dailyGoalSessions: 0,
        settings: { ...saved.settings, focusMinutes: 0 },
        sound: { enabled: true, volume: 150 },
        history: [{ date: '2026/12/12', sessions: 2, focusSeconds: 3000 }],
        totalFocusSessions: -1,
        totalFocusSeconds: -1,
      }),
    );
    const loaded = loadPersisted();
    expect(loaded.version).toBe(9);
    expect(loaded.settings).toEqual(DEFAULT_PERSISTED.settings);
    expect(loaded.sound).toEqual(DEFAULT_SOUND);
    expect(loaded.dailyGoalSessions).toBe(DEFAULT_PERSISTED.dailyGoalSessions);
    expect(loaded.history).toEqual([]);
    expect(loaded.totalFocusSessions).toBe(0);
    expect(loaded.longestFocusSeconds).toBe(0);
  });

  it('v5の各項目が不正なときは既定値で補ってv9へ移行する', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 5,
        dailyGoalSessions: 0,
        settings: { ...saved.settings, focusMinutes: 0 },
        sound: { enabled: true, volume: 150 },
        history: [{ date: '2026/12/12', sessions: 2, focusSeconds: 3000 }],
        totalFocusSessions: -1,
        totalFocusSeconds: -1,
        longestFocusSeconds: -1,
      }),
    );
    const loaded = loadPersisted();
    expect(loaded.version).toBe(9);
    expect(loaded.settings).toEqual(DEFAULT_PERSISTED.settings);
    expect(loaded.sound).toEqual(DEFAULT_SOUND);
    expect(loaded.dailyGoalSessions).toBe(DEFAULT_PERSISTED.dailyGoalSessions);
    expect(loaded.history).toEqual([]);
    expect(loaded.totalFocusSessions).toBe(0);
    expect(loaded.longestFocusSeconds).toBe(0);
  });

  it('v6の保存データは休憩回数を0で補ってv9へ移行し、履歴と累計を保つ', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 6,
        dailyGoalSessions: 6,
        settings: saved.settings,
        sound: saved.sound,
        history: [{ date: '2026-12-12', sessions: 2, focusSeconds: 3000, breakSeconds: 600 }],
        totalFocusSessions: 5,
        totalFocusSeconds: 9000,
        longestFocusSeconds: 1800,
      }),
    );
    const loaded = loadPersisted();
    expect(loaded.version).toBe(9);
    expect(loaded.history).toEqual([
      { date: '2026-12-12', sessions: 2, focusSeconds: 3000, breakSeconds: 600, breakSessions: 0 },
    ]);
    expect(loaded.totalFocusSessions).toBe(5);
    expect(loaded.longestFocusSeconds).toBe(1800);
  });

  it('v7の保存データは最短集中セッションを0で補ってv9へ移行し、履歴と最長を保つ', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 7,
        dailyGoalSessions: 6,
        settings: saved.settings,
        sound: saved.sound,
        history: [
          {
            date: '2026-12-12',
            sessions: 2,
            focusSeconds: 3000,
            breakSeconds: 600,
            breakSessions: 2,
          },
        ],
        totalFocusSessions: 5,
        totalFocusSeconds: 9000,
        longestFocusSeconds: 1800,
      }),
    );
    const loaded = loadPersisted();
    expect(loaded.version).toBe(9);
    expect(loaded.shortestFocusSeconds).toBe(0);
    expect(loaded.longestFocusSeconds).toBe(1800);
    expect(loaded.history).toEqual(saved.history);
  });

  it('v7の各項目が不正なときは既定値で補ってv9へ移行する', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 7,
        dailyGoalSessions: 0,
        settings: { ...saved.settings, focusMinutes: 0 },
        sound: { enabled: true, volume: 150 },
        history: [{ date: '2026/12/12', sessions: 2, focusSeconds: 3000 }],
        totalFocusSessions: -1,
        totalFocusSeconds: -1,
        longestFocusSeconds: -1,
      }),
    );
    const loaded = loadPersisted();
    expect(loaded.version).toBe(9);
    expect(loaded.settings).toEqual(DEFAULT_PERSISTED.settings);
    expect(loaded.sound).toEqual(DEFAULT_SOUND);
    expect(loaded.dailyGoalSessions).toBe(DEFAULT_PERSISTED.dailyGoalSessions);
    expect(loaded.history).toEqual([]);
    expect(loaded.totalFocusSessions).toBe(0);
    expect(loaded.longestFocusSeconds).toBe(0);
    expect(loaded.shortestFocusSeconds).toBe(0);
  });

  it('v8の保存データは中央値の分布を空で補ってv9へ移行し、他を保つ', () => {
    const { focusSessionMinuteCounts: _counts, ...rest } = saved;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...rest, version: 8 }));
    const loaded = loadPersisted();
    expect(loaded.version).toBe(9);
    expect(loaded.focusSessionMinuteCounts).toHaveLength(121);
    expect(loaded.focusSessionMinuteCounts.every((c) => c === 0)).toBe(true);
    expect(loaded.shortestFocusSeconds).toBe(900);
    expect(loaded.history).toEqual(saved.history);
  });

  it('中央値の分布が不正なときは空の分布で読み込む', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...saved, focusSessionMinuteCounts: [1, -1] }),
    );
    const loaded = loadPersisted();
    expect(loaded.focusSessionMinuteCounts).toHaveLength(121);
    expect(loaded.focusSessionMinuteCounts.every((c) => c === 0)).toBe(true);
  });

  it('最長集中セッションが負の数のときは0にする', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, longestFocusSeconds: -1 }));
    expect(loadPersisted().longestFocusSeconds).toBe(0);
  });

  it('localStorageが使えないときも例外を投げず既定値を返す', () => {
    const original = window.localStorage.getItem.bind(window.localStorage);
    window.localStorage.getItem = () => {
      throw new Error('unavailable');
    };
    try {
      expect(loadPersisted()).toEqual(DEFAULT_PERSISTED);
    } finally {
      window.localStorage.getItem = original;
    }
  });
});
