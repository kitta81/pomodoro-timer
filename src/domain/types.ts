/** ポモドーロのフェーズ */
export type Phase = 'focus' | 'shortBreak' | 'longBreak';

/** タイマーの動作状態 */
export type TimerStatus = 'idle' | 'running' | 'paused';

/** 時間設定（すべて分単位） */
export interface TimerSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  /** 長い休憩に入るまでの集中セッション数 */
  sessionsBeforeLongBreak: number;
}

export const DEFAULT_SETTINGS: TimerSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
};

/** サウンド設定 */
export interface SoundSettings {
  /** 効果音のオン・オフ */
  enabled: boolean;
  /** 音量（0〜100%） */
  volume: number;
}

export const DEFAULT_SOUND: SoundSettings = {
  enabled: true,
  volume: 55,
};

/** タイマーの状態（実行中の状態はセッション内のみで、永続化しない） */
export interface PomodoroState {
  phase: Phase;
  status: TimerStatus;
  remainingSeconds: number;
  /** 現在のサイクル内で完了した集中セッション数（長い休憩でリセット） */
  cycleFocusSessions: number;
  /** 累計の集中セッション数 */
  totalFocusSessions: number;
  /** 累計の集中時間（秒） */
  totalFocusSeconds: number;
  /** 集中セッションが完了した直後（Limit Break 演出の表示フラグ） */
  limitBreak: boolean;
}

/** localStorage に保存する内容（スキーマ v2） */
export interface PersistedPomodoro {
  version: 2;
  settings: TimerSettings;
  sound: SoundSettings;
  totalFocusSessions: number;
  totalFocusSeconds: number;
}
