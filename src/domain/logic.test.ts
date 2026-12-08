import { describe, expect, it } from 'vitest';
import {
  advancePhase,
  createTimer,
  DEFAULT_SETTINGS,
  elapsedSeconds,
  formatTime,
  pauseTimer,
  phaseDurationSeconds,
  phaseLabel,
  resetTimer,
  skipPhase,
  startTimer,
  tick,
  type PomodoroState,
} from './logic';

function runningFocus(remainingSeconds = 60): PomodoroState {
  return {
    phase: 'focus',
    status: 'running',
    remainingSeconds,
    cycleFocusSessions: 0,
    totalFocusSessions: 0,
    totalFocusSeconds: 0,
    limitBreak: false,
  };
}

describe('formatTime', () => {
  it('25分を「25:00」と表示する', () => {
    expect(formatTime(25 * 60)).toBe('25:00');
  });

  it('1分5秒を「01:05」と表示する', () => {
    expect(formatTime(65)).toBe('01:05');
  });

  it('0秒を「00:00」と表示する', () => {
    expect(formatTime(0)).toBe('00:00');
  });

  it('60分以上も分で表示する', () => {
    expect(formatTime(90 * 60)).toBe('90:00');
  });
});

describe('phaseDurationSeconds', () => {
  it('集中は設定の集中時間（分）を秒にする', () => {
    expect(phaseDurationSeconds('focus', DEFAULT_SETTINGS)).toBe(25 * 60);
  });

  it('休憩は設定の休憩時間（分）を秒にする', () => {
    expect(phaseDurationSeconds('shortBreak', DEFAULT_SETTINGS)).toBe(5 * 60);
  });

  it('長い休憩は設定の長い休憩時間（分）を秒にする', () => {
    expect(phaseDurationSeconds('longBreak', DEFAULT_SETTINGS)).toBe(15 * 60);
  });
});

describe('phaseLabel', () => {
  it('フォーカスは「フォーカス」', () => {
    expect(phaseLabel('focus')).toBe('フォーカス');
  });

  it('ブレイクは「ブレイク」', () => {
    expect(phaseLabel('shortBreak')).toBe('ブレイク');
  });

  it('ロングブレイクは「ロングブレイク」', () => {
    expect(phaseLabel('longBreak')).toBe('ロングブレイク');
  });
});

describe('createTimer', () => {
  it('集中フェーズ・停止中・満タンで始まる', () => {
    const state = createTimer(DEFAULT_SETTINGS);
    expect(state.phase).toBe('focus');
    expect(state.status).toBe('idle');
    expect(state.remainingSeconds).toBe(25 * 60);
    expect(state.cycleFocusSessions).toBe(0);
    expect(state.totalFocusSessions).toBe(0);
    expect(state.totalFocusSeconds).toBe(0);
    expect(state.limitBreak).toBe(false);
  });

  it('引き継いだ累計を初期状態に載せる', () => {
    const state = createTimer(DEFAULT_SETTINGS, {
      totalFocusSessions: 3,
      totalFocusSeconds: 4500,
    });
    expect(state.totalFocusSessions).toBe(3);
    expect(state.totalFocusSeconds).toBe(4500);
  });
});

describe('startTimer / pauseTimer', () => {
  it('停止中から開始できる', () => {
    const state = startTimer(createTimer(DEFAULT_SETTINGS));
    expect(state.status).toBe('running');
  });

  it('実行中から一時停止できる', () => {
    const state = pauseTimer(startTimer(createTimer(DEFAULT_SETTINGS)));
    expect(state.status).toBe('paused');
  });

  it('一時停止中から再開できる', () => {
    const state = startTimer(pauseTimer(startTimer(createTimer(DEFAULT_SETTINGS))));
    expect(state.status).toBe('running');
  });
});

describe('tick', () => {
  it('実行中は1秒減る', () => {
    const state = tick(runningFocus(60), DEFAULT_SETTINGS);
    expect(state.remainingSeconds).toBe(59);
    expect(state.phase).toBe('focus');
    expect(state.status).toBe('running');
  });

  it('停止中は減らない', () => {
    const state = createTimer(DEFAULT_SETTINGS);
    expect(tick(state, DEFAULT_SETTINGS)).toEqual(state);
  });

  it('一時停止中は減らない', () => {
    const state = pauseTimer(startTimer(createTimer(DEFAULT_SETTINGS)));
    expect(tick(state, DEFAULT_SETTINGS)).toEqual(state);
  });

  it('残り1秒で集中が終わると休憩に移り、Limit Breakになる', () => {
    const state = tick(runningFocus(1), DEFAULT_SETTINGS);
    expect(state.phase).toBe('shortBreak');
    expect(state.status).toBe('idle');
    expect(state.remainingSeconds).toBe(5 * 60);
    expect(state.limitBreak).toBe(true);
    expect(state.cycleFocusSessions).toBe(1);
    expect(state.totalFocusSessions).toBe(1);
    expect(state.totalFocusSeconds).toBe(25 * 60);
  });

  it('4回目の集中が終わると長い休憩に入る', () => {
    const before: PomodoroState = {
      ...runningFocus(1),
      cycleFocusSessions: 3,
      totalFocusSessions: 3,
      totalFocusSeconds: 3 * 25 * 60,
    };
    const state = tick(before, DEFAULT_SETTINGS);
    expect(state.phase).toBe('longBreak');
    expect(state.remainingSeconds).toBe(15 * 60);
    expect(state.cycleFocusSessions).toBe(0);
    expect(state.limitBreak).toBe(true);
    expect(state.totalFocusSessions).toBe(4);
  });

  it('休憩が終わると集中に戻り、Limit Breakは消える', () => {
    const before: PomodoroState = {
      phase: 'shortBreak',
      status: 'running',
      remainingSeconds: 1,
      cycleFocusSessions: 1,
      totalFocusSessions: 1,
      totalFocusSeconds: 25 * 60,
      limitBreak: true,
    };
    const state = tick(before, DEFAULT_SETTINGS);
    expect(state.phase).toBe('focus');
    expect(state.remainingSeconds).toBe(25 * 60);
    expect(state.status).toBe('idle');
    expect(state.limitBreak).toBe(false);
  });
});

describe('advancePhase', () => {
  it('集中から休憩へ進む', () => {
    const state = advancePhase(runningFocus(0), DEFAULT_SETTINGS);
    expect(state.phase).toBe('shortBreak');
  });

  it('休憩から集中へ進む', () => {
    const before: PomodoroState = {
      phase: 'shortBreak',
      status: 'running',
      remainingSeconds: 0,
      cycleFocusSessions: 1,
      totalFocusSessions: 1,
      totalFocusSeconds: 25 * 60,
      limitBreak: false,
    };
    const state = advancePhase(before, DEFAULT_SETTINGS);
    expect(state.phase).toBe('focus');
    expect(state.remainingSeconds).toBe(25 * 60);
  });
});

describe('skipPhase', () => {
  it('集中をスキップしてもセッション数もLimit Breakも増えない', () => {
    const state = skipPhase(runningFocus(60), DEFAULT_SETTINGS);
    expect(state.phase).toBe('shortBreak');
    expect(state.status).toBe('idle');
    expect(state.remainingSeconds).toBe(5 * 60);
    expect(state.cycleFocusSessions).toBe(0);
    expect(state.totalFocusSessions).toBe(0);
    expect(state.limitBreak).toBe(false);
  });

  it('休憩をスキップすると集中に戻る', () => {
    const before: PomodoroState = {
      phase: 'shortBreak',
      status: 'running',
      remainingSeconds: 60,
      cycleFocusSessions: 1,
      totalFocusSessions: 1,
      totalFocusSeconds: 25 * 60,
      limitBreak: false,
    };
    const state = skipPhase(before, DEFAULT_SETTINGS);
    expect(state.phase).toBe('focus');
    expect(state.remainingSeconds).toBe(25 * 60);
  });
});

describe('resetTimer', () => {
  it('現在のフェーズを満タンに戻し、停止中にする', () => {
    const before: PomodoroState = {
      ...runningFocus(30),
      cycleFocusSessions: 1,
      totalFocusSessions: 1,
      totalFocusSeconds: 25 * 60,
      limitBreak: true,
    };
    const state = resetTimer(before, DEFAULT_SETTINGS);
    expect(state.phase).toBe('focus');
    expect(state.status).toBe('idle');
    expect(state.remainingSeconds).toBe(25 * 60);
    expect(state.limitBreak).toBe(false);
    expect(state.totalFocusSessions).toBe(1);
  });
});

describe('elapsedSeconds', () => {
  it('経過時間は全体から残りを引いたもの', () => {
    expect(elapsedSeconds(runningFocus(60), DEFAULT_SETTINGS)).toBe(25 * 60 - 60);
  });

  it('開始直後は0', () => {
    expect(elapsedSeconds(createTimer(DEFAULT_SETTINGS), DEFAULT_SETTINGS)).toBe(0);
  });
});
