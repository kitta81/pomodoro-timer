import { fireEvent, render, screen, within } from '@testing-library/react';
import { act, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SoundProvider } from '@bruceblay/materia-ui';
import PomodoroTimer from './PomodoroTimer';

function wrapper({ children }: { children: ReactNode }) {
  return <SoundProvider defaultEnabled={false}>{children}</SoundProvider>;
}

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function changeSelect(label: string, text: string) {
  fireEvent.click(screen.getByRole('combobox', { name: label }));
  // 選択肢リストは popover で描画されるため、リストボックス内に絞って拾う
  const listbox = document.querySelector(`[role="listbox"][aria-label="${label}"]`);
  if (!(listbox instanceof HTMLElement)) {
    throw new Error('選択肢リストが見つかりません');
  }
  fireEvent.click(within(listbox).getByText(text));
}

function changeFocusMinutes(minutes: string) {
  changeSelect('集中時間', `${minutes}分`);
}

describe('PomodoroTimer', () => {
  it('初期表示は集中25:00', () => {
    render(<PomodoroTimer />, { wrapper });
    expect(screen.getByText('集中')).toBeInTheDocument();
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('25:00');
    expect(screen.getByRole('meter')).toBeInTheDocument();
  });

  it('スタートすると時間が減り、一時停止すると止まる', () => {
    render(<PomodoroTimer />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'スタート' }));
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('24:58');
    fireEvent.click(screen.getByRole('button', { name: '一時停止' }));
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('24:58');
  });

  it('リセットすると満タンに戻る', () => {
    render(<PomodoroTimer />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'スタート' }));
    act(() => vi.advanceTimersByTime(5000));
    fireEvent.click(screen.getByRole('button', { name: 'リセット' }));
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('25:00');
  });

  it('スキップすると休憩に移る', () => {
    render(<PomodoroTimer />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'スキップ' }));
    expect(screen.getByText('休憩')).toBeInTheDocument();
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('05:00');
  });

  it('集中時間を変えると残り時間が変わる', () => {
    render(<PomodoroTimer />, { wrapper });
    changeFocusMinutes('15');
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('15:00');
  });

  it('休憩時間・長い休憩時間・回数を変えられる', () => {
    render(<PomodoroTimer />, { wrapper });
    changeSelect('休憩時間', '10分');
    fireEvent.click(screen.getByRole('button', { name: 'スキップ' }));
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('10:00');
    changeSelect('長い休憩時間', '20分');
    changeSelect('長い休憩までの回数', '3回');
    expect(screen.getByText('0/3')).toBeInTheDocument();
  });

  it('集中が終わると Limit Break が出て、閉じると休憩になる', () => {
    render(<PomodoroTimer />, { wrapper });
    changeFocusMinutes('15');
    fireEvent.click(screen.getByRole('button', { name: 'スタート' }));
    act(() => vi.advanceTimersByTime(15 * 60 * 1000));
    expect(screen.getByRole('dialog', { name: 'Limit Break' })).toBeInTheDocument();
    expect(screen.getByText('休憩')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '休憩に入る' }));
    expect(screen.queryByRole('dialog', { name: 'Limit Break' })).toBeNull();
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('05:00');
  });

  it('効果音のオン・オフを切り替えられる', () => {
    render(<PomodoroTimer />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: '効果音: オフ' }));
    expect(screen.getByRole('button', { name: '効果音: オン' })).toBeInTheDocument();
  });
});
