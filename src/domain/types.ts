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

/** 1日の目標セッション数の既定値 */
export const DEFAULT_DAILY_GOAL_SESSIONS = 8;

/** 日別の集中セッション記録 */
export interface HistoryDay {
  /** 日付（YYYY-MM-DD、ローカル） */
  date: string;
  /** その日に完了した集中セッション数 */
  sessions: number;
  /** その日の集中時間の合計（秒） */
  focusSeconds: number;
  /** その日に完了した休憩時間の合計（秒） */
  breakSeconds: number;
  /** その日に完了した休憩の回数 */
  breakSessions: number;
}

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

/** localStorage に保存する内容（スキーマ v9） */
export interface PersistedPomodoro {
  version: 9;
  settings: TimerSettings;
  sound: SoundSettings;
  /** 1日の目標セッション数。変更してもタイマーはリセットしないため settings とは分ける */
  dailyGoalSessions: number;
  /** 日別の集中セッション記録（過去31日分まで） */
  history: HistoryDay[];
  totalFocusSessions: number;
  totalFocusSeconds: number;
  /** これまでに完了した集中セッションのうち最も長かった1回の長さ（秒）。記録がなければ0 */
  longestFocusSeconds: number;
  /** これまでに完了した集中セッションのうち最も短かった1回の長さ（秒）。記録がなければ0 */
  shortestFocusSeconds: number;
  /** 中央値計算用の分布（添字が集中時間の分、値がその長さで完了した回数。長さ121） */
  focusSessionMinuteCounts: number[];
}
