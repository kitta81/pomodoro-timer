import type { Phase, PomodoroState, TimerSettings } from './types';

export type { Phase, PomodoroState, TimerSettings } from './types';
export { DEFAULT_SETTINGS } from './types';

/** フェーズの長さ（秒） */
export function phaseDurationSeconds(phase: Phase, settings: TimerSettings): number {
  switch (phase) {
    case 'focus':
      return settings.focusMinutes * 60;
    case 'shortBreak':
      return settings.shortBreakMinutes * 60;
    case 'longBreak':
      return settings.longBreakMinutes * 60;
  }
}

/** フェーズの表示名（漢字は使わない。ピクセルフォントの対象外で崩れるため） */
export function phaseLabel(phase: Phase): string {
  switch (phase) {
    case 'focus':
      return 'フォーカス';
    case 'shortBreak':
      return 'ブレイク';
    case 'longBreak':
      return 'ロングブレイク';
  }
}

/** 秒数を「MM:SS」形式にする（60分以上も分で表示する） */
export function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export interface TimerTotals {
  totalFocusSessions: number;
  totalFocusSeconds: number;
}

/** 初期状態を作る。累計は引き継げる */
export function createTimer(
  settings: TimerSettings,
  totals: TimerTotals = { totalFocusSessions: 0, totalFocusSeconds: 0 },
): PomodoroState {
  return {
    phase: 'focus',
    status: 'idle',
    remainingSeconds: phaseDurationSeconds('focus', settings),
    cycleFocusSessions: 0,
    totalFocusSessions: totals.totalFocusSessions,
    totalFocusSeconds: totals.totalFocusSeconds,
    limitBreak: false,
  };
}

/** 開始（一時停止からの再開も同じ） */
export function startTimer(state: PomodoroState): PomodoroState {
  return { ...state, status: 'running' };
}

/** 一時停止 */
export function pauseTimer(state: PomodoroState): PomodoroState {
  return { ...state, status: 'paused' };
}

/** 現在のフェーズを満タンに戻して停止する（累計は残す） */
export function resetTimer(state: PomodoroState, settings: TimerSettings): PomodoroState {
  return {
    ...state,
    status: 'idle',
    remainingSeconds: phaseDurationSeconds(state.phase, settings),
    limitBreak: false,
  };
}

/** 1秒進める。実行中でなければそのまま返す。残りが0になったら次のフェーズへ */
export function tick(state: PomodoroState, settings: TimerSettings): PomodoroState {
  if (state.status !== 'running') {
    return state;
  }
  if (state.remainingSeconds <= 1) {
    return advancePhase({ ...state, remainingSeconds: 0 }, settings);
  }
  return { ...state, remainingSeconds: state.remainingSeconds - 1 };
}

/** 次のフェーズへ進む。集中が完了した場合は回数を数え、Limit Break にする */
export function advancePhase(state: PomodoroState, settings: TimerSettings): PomodoroState {
  if (state.phase === 'focus') {
    const cycleFocusSessions = state.cycleFocusSessions + 1;
    const isLongBreak = cycleFocusSessions >= settings.sessionsBeforeLongBreak;
    const nextPhase: Phase = isLongBreak ? 'longBreak' : 'shortBreak';
    return {
      ...state,
      phase: nextPhase,
      status: 'idle',
      remainingSeconds: phaseDurationSeconds(nextPhase, settings),
      cycleFocusSessions: isLongBreak ? 0 : cycleFocusSessions,
      totalFocusSessions: state.totalFocusSessions + 1,
      totalFocusSeconds: state.totalFocusSeconds + phaseDurationSeconds('focus', settings),
      limitBreak: true,
    };
  }
  return {
    ...state,
    phase: 'focus',
    status: 'idle',
    remainingSeconds: phaseDurationSeconds('focus', settings),
    limitBreak: false,
  };
}

/** 次のフェーズへ進むが、集中の完了としては数えない */
export function skipPhase(state: PomodoroState, settings: TimerSettings): PomodoroState {
  const nextPhase: Phase = state.phase === 'focus' ? 'shortBreak' : 'focus';
  return {
    ...state,
    phase: nextPhase,
    status: 'idle',
    remainingSeconds: phaseDurationSeconds(nextPhase, settings),
    limitBreak: false,
  };
}

/** 開始からの経過時間（秒） */
export function elapsedSeconds(state: PomodoroState, settings: TimerSettings): number {
  return phaseDurationSeconds(state.phase, settings) - state.remainingSeconds;
}
