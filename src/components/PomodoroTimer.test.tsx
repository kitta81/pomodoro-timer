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
  changeSelect('フォーカス', `${minutes} min`);
}

describe('PomodoroTimer', () => {
  it('初期表示はフォーカス25:00', () => {
    render(<PomodoroTimer />, { wrapper });
    expect(screen.getByText('フォーカス', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('25:00');
    expect(screen.getByRole('meter', { name: 'ATB' })).toBeInTheDocument();
  });

  it('スタートすると時間が減り、ポーズすると止まる', () => {
    render(<PomodoroTimer />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'スタート' }));
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('24:58');
    fireEvent.click(screen.getByRole('button', { name: 'ポーズ' }));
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

  it('スキップするとブレイクに移る', () => {
    render(<PomodoroTimer />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'スキップ' }));
    expect(screen.getByText('ブレイク', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('05:00');
  });

  it('フォーカス時間を変えると残り時間が変わる', () => {
    render(<PomodoroTimer />, { wrapper });
    changeFocusMinutes('15');
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('15:00');
  });

  it('ブレイク時間・ロングブレイク時間・回数を変えられる', () => {
    render(<PomodoroTimer />, { wrapper });
    changeSelect('ブレイク', '10 min');
    fireEvent.click(screen.getByRole('button', { name: 'スキップ' }));
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('10:00');
    changeSelect('ロングブレイク', '20 min');
    changeSelect('ロングブレイクまで', '3');
    expect(screen.getByText('0/3')).toBeInTheDocument();
  });

  it('ブレイクプリセット（5分／10分／15分）をワンタップで切り替えられる', () => {
    render(<PomodoroTimer />, { wrapper });
    expect(screen.getByRole('button', { name: 'ブレイク 5 min' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    fireEvent.click(screen.getByRole('button', { name: 'ブレイク 15 min' }));
    expect(screen.getByRole('button', { name: 'ブレイク 15 min' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'ブレイク 5 min' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    fireEvent.click(screen.getByRole('button', { name: 'スキップ' }));
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('15:00');
    fireEvent.click(screen.getByRole('button', { name: 'ブレイク 10 min' }));
    fireEvent.click(screen.getByRole('button', { name: 'スキップ' }));
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('10:00');
  });

  it('フォーカスが終わると Limit Break が出て、閉じるとブレイクになる', () => {
    render(<PomodoroTimer />, { wrapper });
    changeFocusMinutes('15');
    fireEvent.click(screen.getByRole('button', { name: 'スタート' }));
    act(() => vi.advanceTimersByTime(15 * 60 * 1000));
    expect(screen.getByRole('dialog', { name: 'Limit Break' })).toBeInTheDocument();
    expect(screen.getByText('ブレイク', { selector: 'p' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'ブレイクをはじめる' }));
    expect(screen.queryByRole('dialog', { name: 'Limit Break' })).toBeNull();
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('05:00');
  });

  it('セッション履歴のグラフが表示される', () => {
    render(<PomodoroTimer />, { wrapper });
    const chart = screen.getByRole('img', { name: 'セッション' });
    expect(chart).toBeInTheDocument();
    expect(within(chart).getAllByRole('meter')).toHaveLength(7);
  });

  it('サウンドのオン・オフを切り替えられる', () => {
    render(<PomodoroTimer />, { wrapper });
    const button = screen.getByRole('button', { name: 'サウンド: オン' });
    expect(button).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(button);
    expect(screen.getByRole('button', { name: 'サウンド: オフ' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('ボリュームスライダーで音量を変えられる', () => {
    render(<PomodoroTimer />, { wrapper });
    const slider = screen.getByRole('slider', { name: 'ボリューム' });
    expect(screen.getByText('55%')).toBeInTheDocument();
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(screen.getByText('60%')).toBeInTheDocument();
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    expect(screen.getByText('55%')).toBeInTheDocument();
  });

  it('ボリュームを変えてもタイマーはリセットされない', () => {
    render(<PomodoroTimer />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'スタート' }));
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('24:57');
    const slider = screen.getByRole('slider', { name: 'ボリューム' });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('24:57');
  });

  it('サウンド設定が保存され、再表示しても引き継がれる', () => {
    const { unmount } = render(<PomodoroTimer />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'サウンド: オン' }));
    const slider = screen.getByRole('slider', { name: 'ボリューム' });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    unmount();
    render(<PomodoroTimer />, { wrapper });
    expect(screen.getByRole('button', { name: 'サウンド: オフ' })).toBeInTheDocument();
    expect(screen.getByText('65%')).toBeInTheDocument();
  });
});
