import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { lastNDays, type HistoryDay } from '../domain/history';
import SessionHistoryChart from './SessionHistoryChart';

const history: HistoryDay[] = [
  { date: '2026-12-10', sessions: 2, focusSeconds: 3000 },
  { date: '2026-12-12', sessions: 1, focusSeconds: 1500 },
];

describe('SessionHistoryChart', () => {
  it('過去7日分のセッション数を棒グラフで表示する', () => {
    render(<SessionHistoryChart history={history} today={new Date(2026, 11, 12)} />);
    expect(screen.getByRole('img', { name: 'セッション' })).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: '12/6 Sun' })).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByRole('meter', { name: '12/10 Thu' })).toHaveAttribute('aria-valuenow', '2');
    expect(screen.getByRole('meter', { name: '12/11 Fri' })).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByRole('meter', { name: '12/12 Sat' })).toHaveAttribute('aria-valuenow', '1');
    expect(screen.getAllByRole('meter')).toHaveLength(7);
  });

  it('履歴が空でも7日分のグラフを表示する', () => {
    render(<SessionHistoryChart history={[]} today={new Date(2026, 11, 12)} />);
    expect(screen.getByRole('img', { name: 'セッション' })).toBeInTheDocument();
    expect(screen.getAllByRole('meter')).toHaveLength(7);
    for (const meter of screen.getAllByRole('meter')) {
      expect(meter).toHaveAttribute('aria-valuenow', '0');
    }
  });

  it('表示する日数は lastNDays と一致する', () => {
    const days = lastNDays(history, 7, '2026-12-12');
    expect(days).toHaveLength(7);
    expect(days[4]).toEqual({ date: '2026-12-10', sessions: 2, focusSeconds: 3000 });
  });
});
