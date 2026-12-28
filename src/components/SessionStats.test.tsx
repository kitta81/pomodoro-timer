import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SessionStats, { formatTotalTime } from './SessionStats';

describe('formatTotalTime', () => {
  it('0秒は「0min」', () => {
    expect(formatTotalTime(0)).toBe('0min');
  });

  it('90分は「1h 30min」', () => {
    expect(formatTotalTime(90 * 60)).toBe('1h 30min');
  });

  it('45分は「45min」', () => {
    expect(formatTotalTime(45 * 60)).toBe('45min');
  });
});

describe('SessionStats', () => {
  it('セッション数とフォーカス時間とサイクルを表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('1h 30min')).toBeInTheDocument();
    expect(screen.getByText('1/4')).toBeInTheDocument();
  });

  it('今日の集中時間を表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('キョウ')).toBeInTheDocument();
    expect(screen.getByText('25min')).toBeInTheDocument();
  });

  it('週間合計の集中時間を漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('1シュウカン')).toBeInTheDocument();
    expect(screen.getByText('2h 30min')).toBeInTheDocument();
  });

  it('直近7日間の1日平均集中時間を漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('7ニチヘイキン')).toBeInTheDocument();
    expect(screen.getByText('21min')).toBeInTheDocument();
  });

  it('月間合計の集中時間を漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('コンゲツ')).toBeInTheDocument();
    expect(screen.getByText('5h 0min')).toBeInTheDocument();
  });

  it('休憩時間の月間合計を漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('コンゲツブレイク')).toBeInTheDocument();
    expect(screen.getByText('1h 0min')).toBeInTheDocument();
  });

  it('最長集中セッションを漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('サイチョウ')).toBeInTheDocument();
    expect(screen.getByText('50min')).toBeInTheDocument();
  });

  it('集中セッションの平均時間を漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('ヘイキン')).toBeInTheDocument();
    expect(screen.getByText('18min')).toBeInTheDocument();
  });

  it('平均時間が25.5分のとき分単位で四捨五入して26minと表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={2}
        totalFocusSeconds={51 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('26min')).toBeInTheDocument();
  });

  it('セッション数が0のとき平均時間は0minと表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={0}
        totalFocusSeconds={0}
        todayFocusSeconds={0}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={0}
        weeklyDailyAverageFocusSeconds={0}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={0}
        monthlyBreakSeconds={0}
        monthlyBreakSessions={0}
        averageBreakSeconds={0}
        longestFocusSeconds={0}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={0}
        cycleFocusSessions={0}
        todaySessions={0}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[0, 0, 0, 0, 0, 0, 0]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('ヘイキン')).toBeInTheDocument();
  });

  it('今週の休憩回数を漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('1シュウカンブレイク')).toBeInTheDocument();
    expect(screen.getByText('9カイ')).toBeInTheDocument();
  });

  it('今週の休憩時間合計を漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('1シュウカンブレイクジカン')).toBeInTheDocument();
    expect(screen.getByText('45min')).toBeInTheDocument();
  });

  it('最短集中セッションを漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('サイタン')).toBeInTheDocument();
    expect(screen.getByText('15min')).toBeInTheDocument();
  });

  it('セッション回数の月間合計を漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('コンゲツカイスウ')).toBeInTheDocument();
    expect(screen.getByText('12カイ')).toBeInTheDocument();
  });

  it('曜日別の集中時間合計を表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('Sun')).toBeInTheDocument();
    expect(screen.getByText('Mon')).toBeInTheDocument();
    expect(screen.getByText('Sat')).toBeInTheDocument();
    expect(screen.getByText('22min')).toBeInTheDocument();
    expect(screen.getByText('33min')).toBeInTheDocument();
  });

  it('集中セッションの中央値を漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('チュウオウチ')).toBeInTheDocument();
    expect(screen.getByText('20min')).toBeInTheDocument();
  });

  it('集中時間の前週比を符号付きで漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('ゼンシュウヒ')).toBeInTheDocument();
    expect(screen.getByText('+20%')).toBeInTheDocument();
  });

  it('前週の記録がないとき前週比は---と表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={null}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('ゼンシュウヒ')).toBeInTheDocument();
    expect(screen.getByText('---')).toBeInTheDocument();
  });

  it('休憩セッションの平均時間を漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('ブレイクヘイキン')).toBeInTheDocument();
    expect(screen.getByText('10min')).toBeInTheDocument();
  });

  it('リセットボタンを押すと onResetTotals が呼ばれる', async () => {
    const user = userEvent.setup();
    const onResetTotals = vi.fn();
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={onResetTotals}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'トータルリセット' }));
    expect(onResetTotals).toHaveBeenCalledTimes(1);
  });
  it('今日の目標に対する進捗を表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={75 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('モクヒョウ')).toBeInTheDocument();
    expect(screen.getByText('3/8 (38%)')).toBeInTheDocument();
  });

  it('目標を達成したら達成を表示し進捗率は100%で頭打ちにする', () => {
    render(
      <SessionStats
        totalFocusSessions={9}
        totalFocusSeconds={225 * 60}
        todayFocusSeconds={225 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={225 * 60}
        weeklyDailyAverageFocusSeconds={32 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={9}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('9/8 (100%) タッセイ!')).toBeInTheDocument();
  });
  it('目標が0でもゼロ除算や達成表示にならない', () => {
    render(
      <SessionStats
        totalFocusSessions={0}
        totalFocusSeconds={0}
        todayFocusSeconds={0}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={0}
        weeklyDailyAverageFocusSeconds={0}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={0}
        todaySessions={0}
        dailyGoalSessions={0}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('0/0 (0%)')).toBeInTheDocument();
  });
  it('今日の休憩時間合計を漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('キョウブレイク')).toBeInTheDocument();
    expect(screen.getByText('12min')).toBeInTheDocument();
  });

  it('今月の休憩セッション数を漢字を使わないラベルで表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('コンゲツブレイクカイスウ')).toBeInTheDocument();
    expect(screen.getByText('7カイ')).toBeInTheDocument();
  });

  it('今月の休憩時間割合を集中と休憩の合計に対する整数%で表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={5}
        totalFocusSeconds={90 * 60}
        todayFocusSeconds={25 * 60}
        todayBreakSeconds={12 * 60}
        weeklyFocusSeconds={150 * 60}
        weeklyDailyAverageFocusSeconds={21 * 60}
        weeklyBreakSessions={9}
        weeklyBreakSeconds={45 * 60}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={300 * 60}
        monthlyBreakSeconds={60 * 60}
        monthlyBreakSessions={7}
        averageBreakSeconds={10 * 60}
        longestFocusSeconds={50 * 60}
        shortestFocusSeconds={15 * 60}
        medianFocusSeconds={20 * 60}
        monthlySessions={12}
        cycleFocusSessions={1}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[11 * 60, 22 * 60, 0, 0, 0, 0, 33 * 60]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('コンゲツブレイクワリアイ')).toBeInTheDocument();
    expect(screen.getByText('17%')).toBeInTheDocument();
  });

  it('今月の記録がなければ休憩時間割合は0%と表示する', () => {
    render(
      <SessionStats
        totalFocusSessions={0}
        totalFocusSeconds={0}
        todayFocusSeconds={0}
        todayBreakSeconds={0}
        weeklyFocusSeconds={0}
        weeklyDailyAverageFocusSeconds={0}
        weeklyBreakSessions={0}
        weeklyBreakSeconds={0}
        weeklyFocusChangePercent={20}
        monthlyFocusSeconds={0}
        monthlyBreakSeconds={0}
        monthlyBreakSessions={0}
        averageBreakSeconds={0}
        longestFocusSeconds={0}
        shortestFocusSeconds={0}
        medianFocusSeconds={0}
        monthlySessions={0}
        cycleFocusSessions={0}
        todaySessions={3}
        dailyGoalSessions={8}
        sessionsBeforeLongBreak={4}
        weekdayFocusSeconds={[0, 0, 0, 0, 0, 0, 0]}
        onResetTotals={() => undefined}
      />,
    );
    expect(screen.getByText('コンゲツブレイクワリアイ')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
  });
});
