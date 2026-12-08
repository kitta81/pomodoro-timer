import { useEffect, useRef, useState } from 'react';
import { useSound } from '@bruceblay/materia-ui';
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
import { loadPersisted, savePersisted } from '../domain/storage';
import type { PomodoroState, TimerSettings } from '../domain/types';

const BASE_TITLE = 'ポモドーロタイマー';

/** ポモドーロタイマーの状態管理。1秒ごとの進行、効果音、タイトル更新、永続化を担う */
export function usePomodoro() {
  const [persisted] = useState(loadPersisted);
  const [settings, setSettingsState] = useState<TimerSettings>(persisted.settings);
  const [state, setState] = useState<PomodoroState>(() =>
    createTimer(persisted.settings, {
      totalFocusSessions: persisted.totalFocusSessions,
      totalFocusSeconds: persisted.totalFocusSeconds,
    }),
  );
  const { play } = useSound();
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  const previousRef = useRef(state);

  // 実行中は1秒ごとに進める
  useEffect(() => {
    if (state.status !== 'running') {
      return undefined;
    }
    const id = window.setInterval(() => {
      setState((prev) => tick(prev, settingsRef.current));
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.status]);

  // フェーズ完了を検知して効果音を鳴らす
  useEffect(() => {
    const prev = previousRef.current;
    if (state.limitBreak && !prev.limitBreak) {
      play('save');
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

  // 設定と累計を保存する
  useEffect(() => {
    savePersisted({
      version: 1,
      settings,
      totalFocusSessions: state.totalFocusSessions,
      totalFocusSeconds: state.totalFocusSeconds,
    });
  }, [settings, state.totalFocusSessions, state.totalFocusSeconds]);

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

  const resetTotals = () =>
    setState((prev) => ({
      ...prev,
      totalFocusSessions: 0,
      totalFocusSeconds: 0,
    }));

  return {
    state,
    settings,
    elapsed: elapsedSeconds(state, settings),
    duration: phaseDurationSeconds(state.phase, settings),
    start,
    pause,
    reset,
    skip,
    dismissLimitBreak,
    updateSettings,
    resetTotals,
  };
}
