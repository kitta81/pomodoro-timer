import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SessionStats, { formatTotalTime } from './SessionStats';

describe('formatTotalTime', () => {
  it('0秒は「0分」', () => {
    expect(formatTotalTime(0)).toBe('0分');
  });

  it('90分は「1時間30分」', () => {
    expect(formatTotalTime(90 * 60)).toBe('1時間30分');
  });

  it('45分は「45分」', () => {
    expect(formatTotalTime(45 * 60)).toBe('45分');
  });
});

describe('SessionStats', () => {
  it('累計のセッション数と集中時間とサイクルを表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        cycleFocusSessions={1}
        sessionsBeforeLongBreak={4}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('5回')).toBeInTheDocument();
    expect(screen.getByText('1時間30分')).toBeInTheDocument();
    expect(screen.getByText('1/4')).toBeInTheDocument();
  });

  it('リセットボタンを押すと onResetTotals が呼ばれる', async () => {
    const user = userEvent.setup();
    const onResetTotals = vi.fn();
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        cycleFocusSessions={1}
        sessionsBeforeLongBreak={4}
        onResetTotals={onResetTotals}
      />,
    );
    await user.click(screen.getByRole('button', { name: '累計をリセット' }));
    expect(onResetTotals).toHaveBeenCalledTimes(1);
  });
});
