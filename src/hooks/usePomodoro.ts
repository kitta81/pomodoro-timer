import { useEffect, useRef, useState } from 'react';
import { useSound } from '@bruceblay/materia-ui';
import {
  recordBreakSession,
  recordFocusSession,
  todayFocusSeconds,
  todaySessions,
  averageBreakSeconds,
  monthlyBreakSeconds,
  monthlyBreakSessions,
  todayBreakSeconds,
  medianFocusSeconds,
  monthlyFocusSeconds,
  monthlySessions,
  recordFocusSessionMinute,
  weeklyBreakSessions,
  weeklyBreakSeconds,
  weeklyDailyAverageFocusSeconds,
  weeklyFocusChangePercent,
  weekdayFocusSeconds,
  weeklyFocusSeconds,
} from '../domain/history';
import {
  createTimer,
  elapsedSeconds,
  formatTime,
  pauseTimer,
  phaseDurationSeconds,
  phaseLabel,
  resetTimer,
  skipPhase,
  startTimer,
  tick,
} from '../domain/logic';
import { emptyFocusSessionMinuteCounts } from '../domain/history';
import { loadPersisted, savePersisted, SCHEMA_VERSION } from '../domain/storage';
import type { HistoryDay, PomodoroState, SoundSettings, TimerSettings } from '../domain/types';

const BASE_TITLE = 'ポモドーロタイマー';

/** ポモドーロタイマーの状態管理。1秒ごとの進行、効果音、タイトル更新、永続化を担う */
export function usePomodoro() {
  const [persisted] = useState(loadPersisted);
  const [settings, setSettingsState] = useState<TimerSettings>(persisted.settings);
  const [sound, setSoundState] = useState<SoundSettings>(persisted.sound);
  const [history, setHistory] = useState<HistoryDay[]>(persisted.history);
  const [dailyGoalSessions, setDailyGoalSessions] = useState(persisted.dailyGoalSessions);
  const [longestFocusSeconds, setLongestFocusSeconds] = useState(persisted.longestFocusSeconds);
  const [shortestFocusSeconds, setShortestFocusSeconds] = useState(persisted.shortestFocusSeconds);
  const [focusSessionMinuteCounts, setFocusSessionMinuteCounts] = useState(
    persisted.focusSessionMinuteCounts,
  );
  const [state, setStateInternal] = useState<PomodoroState>(() =>
    createTimer(persisted.settings, {
      totalFocusSessions: persisted.totalFocusSessions,
      totalFocusSeconds: persisted.totalFocusSeconds,
    }),
  );
  const { play, setEnabled, setVolume } = useSound();
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  const previousRef = useRef(state);
  // インターバルの中でも最新の状態を追うための鏡。休憩の自然な完了
  // （残り1秒からの遷移）をスキップと区別するために使う
  const stateRef = useRef(state);
  // 状態更新と同時に鏡も同期的に更新し、操作直後のティックで古い状態を参照しないようにする
  const setState = (updater: PomodoroState | ((prev: PomodoroState) => PomodoroState)) => {
    setStateInternal((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      stateRef.current = next;
      return next;
    });
  };

  // 実行中は1秒ごとに進める
  useEffect(() => {
    if (state.status !== 'running') {
      return undefined;
    }
    const id = window.setInterval(() => {
      const prev = stateRef.current;
      const next = tick(prev, settingsRef.current);
      stateRef.current = next;
      if (prev.phase !== 'focus' && next.phase === 'focus' && prev.remainingSeconds <= 1) {
        const duration = phaseDurationSeconds(prev.phase, settingsRef.current);
        const now = new Date();
        setHistory((prevHistory) => recordBreakSession(prevHistory, now, duration));
      }
      setState(next);
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.status]);

  // フェーズ完了を検知して効果音を鳴らし、集中の完了を当日の履歴に記録する
  useEffect(() => {
    const prev = previousRef.current;
    if (state.limitBreak && !prev.limitBreak) {
      play('save');
      const now = new Date();
      const duration = phaseDurationSeconds('focus', settingsRef.current);
      setHistory((prevHistory) => recordFocusSession(prevHistory, now, duration));
      setLongestFocusSeconds((prevLongest) => Math.max(prevLongest, duration));
      // 最短は記録なし（0）のときはそのまま、あれば小さい方へ更新する
      setShortestFocusSeconds((prevShortest) =>
        prevShortest === 0 ? duration : Math.min(prevShortest, duration),
      );
      setFocusSessionMinuteCounts((prevCounts) =>
        recordFocusSessionMinute(prevCounts, duration / 60),
      );
    } else if (prev.phase !== 'focus' && state.phase === 'focus' && prev.status === 'running') {
      play('toast');
    }
    previousRef.current = state;
  }, [state, play]);

  // タブのタイトルに残り時間を表示する
  useEffect(() => {
    document.title = `${formatTime(state.remainingSeconds)} ${phaseLabel(state.phase)} - ${BASE_TITLE}`;
    return () => {
      document.title = BASE_TITLE;
    };
  }, [state.remainingSeconds, state.phase]);

  // 設定と累計とサウンドと履歴を保存する
  useEffect(() => {
    savePersisted({
      version: SCHEMA_VERSION,
      settings,
      sound,
      dailyGoalSessions,
      history,
      totalFocusSessions: state.totalFocusSessions,
      totalFocusSeconds: state.totalFocusSeconds,
      longestFocusSeconds,
      shortestFocusSeconds,
      focusSessionMinuteCounts,
    });
  }, [
    settings,
    sound,
    dailyGoalSessions,
    history,
    state.totalFocusSessions,
    state.totalFocusSeconds,
    longestFocusSeconds,
    shortestFocusSeconds,
    focusSessionMinuteCounts,
  ]);

  const start = () => setState((prev) => startTimer(prev));
  const pause = () => setState((prev) => pauseTimer(prev));
  const reset = () => setState((prev) => resetTimer(prev, settingsRef.current));
  const skip = () => setState((prev) => skipPhase(prev, settingsRef.current));
  const dismissLimitBreak = () => setState((prev) => ({ ...prev, limitBreak: false }));

  const updateSettings = (next: Partial<TimerSettings>) => {
    const merged = { ...settingsRef.current, ...next };
    setSettingsState(merged);
    setState((prev) =>
      createTimer(merged, {
        totalFocusSessions: prev.totalFocusSessions,
        totalFocusSeconds: prev.totalFocusSeconds,
      }),
    );
  };

  // サウンド設定の変更はタイマーをリセットしない
  const updateSound = (next: Partial<SoundSettings>) => {
    if (next.enabled !== undefined) {
      setEnabled(next.enabled);
    }
    if (next.volume !== undefined) {
      setVolume(next.volume / 100);
    }
    setSoundState((prev) => ({ ...prev, ...next }));
  };

  // 目標の変更はタイマーをリセットしない
  const updateDailyGoal = (next: number) => setDailyGoalSessions(next);

  const resetTotals = () => {
    setHistory([]);
    setLongestFocusSeconds(0);
    setShortestFocusSeconds(0);
    setFocusSessionMinuteCounts(emptyFocusSessionMinuteCounts());
    setState((prev) => ({
      ...prev,
      totalFocusSessions: 0,
      totalFocusSeconds: 0,
    }));
  };

  const now = new Date();
  return {
    state,
    settings,
    sound,
    history,
    todayFocusSeconds: todayFocusSeconds(history, now),
    todayBreakSeconds: todayBreakSeconds(history, now),
    todaySessions: todaySessions(history, now),
    dailyGoalSessions,
    weeklyFocusSeconds: weeklyFocusSeconds(history, now),
    weeklyDailyAverageFocusSeconds: weeklyDailyAverageFocusSeconds(history, now),
    weeklyBreakSessions: weeklyBreakSessions(history, now),
    weeklyBreakSeconds: weeklyBreakSeconds(history, now),
    weeklyFocusChangePercent: weeklyFocusChangePercent(history, now),
    monthlyFocusSeconds: monthlyFocusSeconds(history, now),
    longestFocusSeconds,
    shortestFocusSeconds,
    medianFocusSeconds: medianFocusSeconds(focusSessionMinuteCounts),
    monthlySessions: monthlySessions(history, now),
    monthlyBreakSeconds: monthlyBreakSeconds(history, now),
    monthlyBreakSessions: monthlyBreakSessions(history, now),
    averageBreakSeconds: averageBreakSeconds(history, now),
    weekdayFocusSeconds: weekdayFocusSeconds(history, now),
    elapsed: elapsedSeconds(state, settings),
    duration: phaseDurationSeconds(state.phase, settings),
    start,
    pause,
    reset,
    skip,
    dismissLimitBreak,
    updateSettings,
    updateSound,
    updateDailyGoal,
    resetTotals,
  };
}
