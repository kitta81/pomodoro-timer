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
  /** 今日を含む過去7日分の集中時間の合計（秒） */
  weeklyFocusSeconds: number;
  cycleFocusSessions: number;
  sessionsBeforeLongBreak: number;
  onResetTotals: () => void;
}

export default function SessionStats({
  totalFocusSessions,
  totalFocusSeconds,
  todayFocusSeconds,
  weeklyFocusSeconds,
  cycleFocusSessions,
  sessionsBeforeLongBreak,
  onResetTotals,
}: SessionStatsProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <Counter
        items={[
          { label: 'セッション', value: `${totalFocusSessions}` },
          { label: 'フォーカス', value: formatTotalTime(totalFocusSeconds) },
          { label: 'キョウ', value: formatTotalTime(todayFocusSeconds) },
          { label: '1シュウカン', value: formatTotalTime(weeklyFocusSeconds) },
          {
            label: 'サイクル',
            value: `${cycleFocusSessions}/${sessionsBeforeLongBreak}`,
          },
        ]}
      />
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button variant="ghost" size="sm" onClick={onResetTotals}>
          トータルリセット
        </Button>
      </div>
    </div>
  );
}
