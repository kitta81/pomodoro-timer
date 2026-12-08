import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App', () => {
  it('タイトルとタイマーが表示される', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'ポモドーロタイマー' })).toBeInTheDocument();
    expect(screen.getByLabelText('残り時間')).toHaveTextContent('25:00');
    expect(screen.getByRole('button', { name: 'スタート' })).toBeInTheDocument();
  });
});
