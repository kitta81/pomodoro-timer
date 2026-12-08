import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_PERSISTED,
  loadPersisted,
  savePersisted,
  STORAGE_KEY,
  type PersistedPomodoro,
} from './storage';

const saved: PersistedPomodoro = {
  version: 1,
  settings: {
    focusMinutes: 30,
    shortBreakMinutes: 10,
    longBreakMinutes: 20,
    sessionsBeforeLongBreak: 3,
  },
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
