import { Button, Counter } from '@bruceblay/materia-ui';

/** 累計の集中時間を「Xh Ymin」または「Ymin」で表示する（漢字は使わない） */
export function formatTotalTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours === 0) {
    return `${minutes}min`;
  }
  return `${hours}h ${minutes}min`;
}

interface SessionStatsProps {
  totalFocusSessions: number;
  totalFocusSeconds: number;
  /** 今日の集中時間の合計（秒） */
  todayFocusSeconds: number;
  /** 今日の休憩時間の合計（秒） */
  todayBreakSeconds: number;
  /** 今日を含む過去7日分の集中時間の合計（秒） */
  weeklyFocusSeconds: number;
  /** 今日を含む過去7日分の1日平均集中時間（秒） */
  weeklyDailyAverageFocusSeconds: number;
  /** 今日を含む過去7日分に完了した休憩の回数 */
  weeklyBreakSessions: number;
  /** 今日を含む過去7日分に完了した休憩時間の合計（秒） */
  weeklyBreakSeconds: number;
  /** 直近7日の集中時間の前週比（整数%）。定義できないときはnull */
  weeklyFocusChangePercent: number | null;
  /** 今月1日から今日までの集中時間の合計（秒） */
  monthlyFocusSeconds: number;
  /** これまでに完了した集中セッションのうち最も長かった1回の長さ（秒） */
  longestFocusSeconds: number;
  /** これまでに完了した集中セッションのうち最も短かった1回の長さ（秒） */
  shortestFocusSeconds: number;
  /** 集中セッションの中央値（秒） */
  medianFocusSeconds: number;
  /** 今月1日から今日までに完了した集中セッションの回数 */
  monthlySessions: number;
  /** 今月1日から今日までに完了した休憩時間の合計（秒） */
  monthlyBreakSeconds: number;
  /** 今月1日から今日までに完了した休憩の回数 */
  monthlyBreakSessions: number;
  /** 休憩セッション1回あたりの平均時間（秒） */
  averageBreakSeconds: number;
  cycleFocusSessions: number;
  /** 今日完了したセッション数 */
  todaySessions: number;
  /** 1日の目標セッション数 */
  dailyGoalSessions: number;
  sessionsBeforeLongBreak: number;
  /** 曜日別の集中時間合計（秒、日曜始まりの7要素） */
  weekdayFocusSeconds: number[];
  onResetTotals: () => void;
}

export default function SessionStats({
  totalFocusSessions,
  totalFocusSeconds,
  todayFocusSeconds,
  todayBreakSeconds,
  weeklyFocusSeconds,
  weeklyDailyAverageFocusSeconds,
  weeklyBreakSessions,
  weeklyBreakSeconds,
  weeklyFocusChangePercent,
  monthlyFocusSeconds,
  longestFocusSeconds,
  shortestFocusSeconds,
  medianFocusSeconds,
  monthlySessions,
  monthlyBreakSeconds,
  monthlyBreakSessions,
  averageBreakSeconds,
  cycleFocusSessions,
  todaySessions,
  dailyGoalSessions,
  sessionsBeforeLongBreak,
  weekdayFocusSeconds,
  onResetTotals,
}: SessionStatsProps) {
  // 集中セッション1回あたりの平均時間。表示が分単位のため分で四捨五入して秒に戻す。記録がなければ0
  const averageFocusSeconds =
    totalFocusSessions > 0 ? Math.round(totalFocusSeconds / 60 / totalFocusSessions) * 60 : 0;
  // 今月の休憩時間割合。集中＋休憩の合計に対する休憩の割合（整数%）。記録がなければ0
  const monthlyTotalSeconds = monthlyFocusSeconds + monthlyBreakSeconds;
  const monthlyBreakPercent =
    monthlyTotalSeconds > 0 ? Math.round((monthlyBreakSeconds / monthlyTotalSeconds) * 100) : 0;
  const goalPercent =
    dailyGoalSessions > 0
      ? Math.min(100, Math.round((todaySessions / dailyGoalSessions) * 100))
      : 0;
  const goalValue = `${todaySessions}/${dailyGoalSessions} (${goalPercent}%)${
    dailyGoalSessions > 0 && todaySessions >= dailyGoalSessions ? ' タッセイ!' : ''
  }`;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <Counter
        items={[
          { label: 'セッション', value: `${totalFocusSessions}` },
          { label: 'フォーカス', value: formatTotalTime(totalFocusSeconds) },
          { label: 'キョウ', value: formatTotalTime(todayFocusSeconds) },
          { label: 'キョウブレイク', value: formatTotalTime(todayBreakSeconds) },
          { label: '1シュウカン', value: formatTotalTime(weeklyFocusSeconds) },
          { label: '7ニチヘイキン', value: formatTotalTime(weeklyDailyAverageFocusSeconds) },
          { label: '1シュウカンブレイク', value: `${weeklyBreakSessions}カイ` },
          { label: '1シュウカンブレイクジカン', value: formatTotalTime(weeklyBreakSeconds) },
          {
            label: 'ゼンシュウヒ',
            value:
              weeklyFocusChangePercent === null
                ? '---'
                : `${weeklyFocusChangePercent > 0 ? '+' : ''}${weeklyFocusChangePercent}%`,
          },
          { label: 'コンゲツ', value: formatTotalTime(monthlyFocusSeconds) },
          { label: 'コンゲツカイスウ', value: `${monthlySessions}カイ` },
          { label: 'コンゲツブレイク', value: formatTotalTime(monthlyBreakSeconds) },
          { label: 'コンゲツブレイクカイスウ', value: `${monthlyBreakSessions}カイ` },
          { label: 'コンゲツブレイクワリアイ', value: `${monthlyBreakPercent}%` },
          { label: 'ブレイクヘイキン', value: formatTotalTime(averageBreakSeconds) },
          { label: 'サイチョウ', value: formatTotalTime(longestFocusSeconds) },
          { label: 'ヘイキン', value: formatTotalTime(averageFocusSeconds) },
          { label: 'チュウオウチ', value: formatTotalTime(medianFocusSeconds) },
          { label: 'サイタン', value: formatTotalTime(shortestFocusSeconds) },
          { label: 'モクヒョウ', value: goalValue },
          {
            label: 'サイクル',
            value: `${cycleFocusSessions}/${sessionsBeforeLongBreak}`,
          },
        ]}
      />
      <Counter
        items={['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, index) => ({
          label,
          value: formatTotalTime(weekdayFocusSeconds[index] ?? 0),
        }))}
      />
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button variant="ghost" size="sm" onClick={onResetTotals}>
          トータルリセット
        </Button>
      </div>
    </div>
  );
}
