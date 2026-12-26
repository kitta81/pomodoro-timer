import {
  emptyFocusSessionMinuteCounts,
  isValidHistory,
  MAX_FOCUS_MINUTES,
  migrateLegacyHistory,
} from './history';
import {
  DEFAULT_DAILY_GOAL_SESSIONS,
  DEFAULT_SETTINGS,
  DEFAULT_SOUND,
  type PersistedPomodoro,
  type SoundSettings,
  type TimerSettings,
} from './types';

export type { HistoryDay, PersistedPomodoro, SoundSettings } from './types';
export { DEFAULT_SOUND } from './types';

/** localStorage のキー */
export const STORAGE_KEY = 'pomodoro-timer-state';

/** 保存データのスキーマバージョン */
export const SCHEMA_VERSION = 9;

export const DEFAULT_PERSISTED: PersistedPomodoro = {
  version: 9,
  settings: DEFAULT_SETTINGS,
  sound: DEFAULT_SOUND,
  dailyGoalSessions: DEFAULT_DAILY_GOAL_SESSIONS,
  history: [],
  totalFocusSessions: 0,
  totalFocusSeconds: 0,
  longestFocusSeconds: 0,
  shortestFocusSeconds: 0,
  focusSessionMinuteCounts: emptyFocusSessionMinuteCounts(),
};

function isValidSettings(value: unknown): value is TimerSettings {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const settings = value as Record<string, unknown>;
  const inRange = (v: unknown, min: number, max: number): boolean =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
  return (
    inRange(settings['focusMinutes'], 1, 120) &&
    inRange(settings['shortBreakMinutes'], 1, 60) &&
    inRange(settings['longBreakMinutes'], 1, 60) &&
    inRange(settings['sessionsBeforeLongBreak'], 1, 10)
  );
}

function isValidSound(value: unknown): value is SoundSettings {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const sound = value as Record<string, unknown>;
  return (
    typeof sound['enabled'] === 'boolean' &&
    typeof sound['volume'] === 'number' &&
    Number.isInteger(sound['volume']) &&
    sound['volume'] >= 0 &&
    sound['volume'] <= 100
  );
}

function validCount(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;
}

function validDailyGoal(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 24
    ? value
    : DEFAULT_DAILY_GOAL_SESSIONS;
}

/** 中央値の分布が正しい形か検証し、不正なら空の分布を返す */
function validFocusSessionMinuteCounts(value: unknown): number[] {
  if (
    !Array.isArray(value) ||
    value.length !== MAX_FOCUS_MINUTES + 1 ||
    !value.every((c) => typeof c === 'number' && Number.isInteger(c) && c >= 0)
  ) {
    return emptyFocusSessionMinuteCounts();
  }
  return value as number[];
}

/** v1 の保存データを v9 へ移行する。サウンド設定と履歴と目標と最長集中セッションは既定値を補う */
function migrateV1(data: Record<string, unknown>): PersistedPomodoro {
  return {
    version: 9,
    settings: isValidSettings(data['settings']) ? data['settings'] : DEFAULT_SETTINGS,
    sound: DEFAULT_SOUND,
    dailyGoalSessions: DEFAULT_DAILY_GOAL_SESSIONS,
    history: [],
    totalFocusSessions: validCount(data['totalFocusSessions']),
    totalFocusSeconds: validCount(data['totalFocusSeconds']),
    longestFocusSeconds: 0,
    shortestFocusSeconds: 0,
    focusSessionMinuteCounts: emptyFocusSessionMinuteCounts(),
  };
}

/**
 * v3 の保存データを v9 へ移行する。目標と最長集中セッションは既定値を補い、履歴は保つ
 */
function migrateV3(data: Record<string, unknown>): PersistedPomodoro {
  return {
    version: 9,
    settings: isValidSettings(data['settings']) ? data['settings'] : DEFAULT_SETTINGS,
    sound: isValidSound(data['sound']) ? data['sound'] : DEFAULT_SOUND,
    dailyGoalSessions: DEFAULT_DAILY_GOAL_SESSIONS,
    history: migrateLegacyHistory(data['history']) ?? [],
    totalFocusSessions: validCount(data['totalFocusSessions']),
    totalFocusSeconds: validCount(data['totalFocusSeconds']),
    longestFocusSeconds: 0,
    shortestFocusSeconds: 0,
    focusSessionMinuteCounts: emptyFocusSessionMinuteCounts(),
  };
}

/** v2 の保存データを v9 へ移行する。履歴は空、目標と最長集中セッションは既定値で補う */
function migrateV2(data: Record<string, unknown>): PersistedPomodoro {
  return {
    version: 9,
    settings: isValidSettings(data['settings']) ? data['settings'] : DEFAULT_SETTINGS,
    sound: isValidSound(data['sound']) ? data['sound'] : DEFAULT_SOUND,
    dailyGoalSessions: DEFAULT_DAILY_GOAL_SESSIONS,
    history: [],
    totalFocusSessions: validCount(data['totalFocusSessions']),
    totalFocusSeconds: validCount(data['totalFocusSeconds']),
    longestFocusSeconds: 0,
    shortestFocusSeconds: 0,
    focusSessionMinuteCounts: emptyFocusSessionMinuteCounts(),
  };
}

/** v4 の保存データを v9 へ移行する。最長集中セッションは既定値で補い、他は保つ */
function migrateV4(data: Record<string, unknown>): PersistedPomodoro {
  return {
    version: 9,
    settings: isValidSettings(data['settings']) ? data['settings'] : DEFAULT_SETTINGS,
    sound: isValidSound(data['sound']) ? data['sound'] : DEFAULT_SOUND,
    dailyGoalSessions: validDailyGoal(data['dailyGoalSessions']),
    history: migrateLegacyHistory(data['history']) ?? [],
    totalFocusSessions: validCount(data['totalFocusSessions']),
    totalFocusSeconds: validCount(data['totalFocusSeconds']),
    longestFocusSeconds: 0,
    shortestFocusSeconds: 0,
    focusSessionMinuteCounts: emptyFocusSessionMinuteCounts(),
  };
}

/** v5 の保存データを v9 へ移行する。休憩時間は0で補い、他は保つ */
function migrateV5(data: Record<string, unknown>): PersistedPomodoro {
  return {
    version: 9,
    settings: isValidSettings(data['settings']) ? data['settings'] : DEFAULT_SETTINGS,
    sound: isValidSound(data['sound']) ? data['sound'] : DEFAULT_SOUND,
    dailyGoalSessions: validDailyGoal(data['dailyGoalSessions']),
    history: migrateLegacyHistory(data['history']) ?? [],
    totalFocusSessions: validCount(data['totalFocusSessions']),
    totalFocusSeconds: validCount(data['totalFocusSeconds']),
    longestFocusSeconds: validCount(data['longestFocusSeconds']),
    shortestFocusSeconds: 0,
    focusSessionMinuteCounts: emptyFocusSessionMinuteCounts(),
  };
}

/** v6 の保存データを v9 へ移行する。休憩回数は0で補い、他は保つ */
function migrateV6(data: Record<string, unknown>): PersistedPomodoro {
  return {
    version: 9,
    settings: isValidSettings(data['settings']) ? data['settings'] : DEFAULT_SETTINGS,
    sound: isValidSound(data['sound']) ? data['sound'] : DEFAULT_SOUND,
    dailyGoalSessions: validDailyGoal(data['dailyGoalSessions']),
    history: migrateLegacyHistory(data['history']) ?? [],
    totalFocusSessions: validCount(data['totalFocusSessions']),
    totalFocusSeconds: validCount(data['totalFocusSeconds']),
    longestFocusSeconds: validCount(data['longestFocusSeconds']),
    shortestFocusSeconds: 0,
    focusSessionMinuteCounts: emptyFocusSessionMinuteCounts(),
  };
}

/** v7 の保存データを v9 へ移行する。最短集中セッションは0で補い、他は保つ */
function migrateV7(data: Record<string, unknown>): PersistedPomodoro {
  return {
    version: 9,
    settings: isValidSettings(data['settings']) ? data['settings'] : DEFAULT_SETTINGS,
    sound: isValidSound(data['sound']) ? data['sound'] : DEFAULT_SOUND,
    dailyGoalSessions: validDailyGoal(data['dailyGoalSessions']),
    history: migrateLegacyHistory(data['history']) ?? [],
    totalFocusSessions: validCount(data['totalFocusSessions']),
    totalFocusSeconds: validCount(data['totalFocusSeconds']),
    longestFocusSeconds: validCount(data['longestFocusSeconds']),
    shortestFocusSeconds: 0,
    focusSessionMinuteCounts: emptyFocusSessionMinuteCounts(),
  };
}

/** v8 の保存データを v9 へ移行する。中央値の分布は空で補い、他は保つ */
function migrateV8(data: Record<string, unknown>): PersistedPomodoro {
  return {
    version: 9,
    settings: isValidSettings(data['settings']) ? data['settings'] : DEFAULT_SETTINGS,
    sound: isValidSound(data['sound']) ? data['sound'] : DEFAULT_SOUND,
    dailyGoalSessions: validDailyGoal(data['dailyGoalSessions']),
    history: isValidHistory(data['history']) ? data['history'] : [],
    totalFocusSessions: validCount(data['totalFocusSessions']),
    totalFocusSeconds: validCount(data['totalFocusSeconds']),
    longestFocusSeconds: validCount(data['longestFocusSeconds']),
    shortestFocusSeconds: validCount(data['shortestFocusSeconds']),
    focusSessionMinuteCounts: emptyFocusSessionMinuteCounts(),
  };
}

/** 保存データを読み込む。無い・壊れている・形式が違うときは既定値を返す */
export function loadPersisted(): PersistedPomodoro {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return DEFAULT_PERSISTED;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return DEFAULT_PERSISTED;
    }
    const data = parsed as Record<string, unknown>;
    if (data['version'] === 1) {
      return migrateV1(data);
    }
    if (data['version'] === 2) {
      return migrateV2(data);
    }
    if (data['version'] === 3) {
      return migrateV3(data);
    }
    if (data['version'] === 4) {
      return migrateV4(data);
    }
    if (data['version'] === 5) {
      return migrateV5(data);
    }
    if (data['version'] === 6) {
      return migrateV6(data);
    }
    if (data['version'] === 7) {
      return migrateV7(data);
    }
    if (data['version'] === 8) {
      return migrateV8(data);
    }
    if (data['version'] !== SCHEMA_VERSION) {
      return DEFAULT_PERSISTED;
    }
    return {
      version: 9,
      settings: isValidSettings(data['settings']) ? data['settings'] : DEFAULT_SETTINGS,
      sound: isValidSound(data['sound']) ? data['sound'] : DEFAULT_SOUND,
      dailyGoalSessions: validDailyGoal(data['dailyGoalSessions']),
      history: isValidHistory(data['history']) ? data['history'] : [],
      totalFocusSessions: validCount(data['totalFocusSessions']),
      totalFocusSeconds: validCount(data['totalFocusSeconds']),
      longestFocusSeconds: validCount(data['longestFocusSeconds']),
      shortestFocusSeconds: validCount(data['shortestFocusSeconds']),
      focusSessionMinuteCounts: validFocusSessionMinuteCounts(data['focusSessionMinuteCounts']),
    };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

/** 保存データを書き込む。失敗しても例外を投げない */
export function savePersisted(data: PersistedPomodoro): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 保存できなくてもタイマーは動かす
  }
}
