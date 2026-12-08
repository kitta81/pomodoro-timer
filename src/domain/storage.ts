import { DEFAULT_SETTINGS, type PersistedPomodoro, type TimerSettings } from './types';

export type { PersistedPomodoro } from './types';

/** localStorage のキー */
export const STORAGE_KEY = 'pomodoro-timer-state';

/** 保存データのスキーマバージョン */
export const SCHEMA_VERSION = 1;

export const DEFAULT_PERSISTED: PersistedPomodoro = {
  version: 1,
  settings: DEFAULT_SETTINGS,
  totalFocusSessions: 0,
  totalFocusSeconds: 0,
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

function validCount(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;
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
    if (data['version'] !== SCHEMA_VERSION) {
      return DEFAULT_PERSISTED;
    }
    return {
      version: 1,
      settings: isValidSettings(data['settings']) ? data['settings'] : DEFAULT_SETTINGS,
      totalFocusSessions: validCount(data['totalFocusSessions']),
      totalFocusSeconds: validCount(data['totalFocusSeconds']),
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
