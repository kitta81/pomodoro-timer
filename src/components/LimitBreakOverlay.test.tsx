import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import LimitBreakOverlay from './LimitBreakOverlay';

describe('LimitBreakOverlay', () => {
  it('閉じているときは何も表示しない', () => {
    render(<LimitBreakOverlay open={false} onClose={() => undefined} />);
    expect(screen.queryByRole('dialog', { name: 'Limit Break' })).toBeNull();
  });

  it('開いているときは LIMIT BREAK とブレイクボタンを表示する', () => {
    render(<LimitBreakOverlay open onClose={() => undefined} />);
    expect(screen.getByRole('dialog', { name: 'Limit Break' })).toBeInTheDocument();
    expect(screen.getByText('LIMIT BREAK!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ブレイクをはじめる' })).toBeInTheDocument();
  });

  it('ブレイクボタンを押すと onClose が呼ばれる', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<LimitBreakOverlay open onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'ブレイクをはじめる' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
