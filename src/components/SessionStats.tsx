import { Button, Counter } from '@bruceblay/materia-ui';

/** 累計の集中時間を「X時間Y分」または「Y分」で表示する */
export function formatTotalTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours === 0) {
    return `${minutes}分`;
  }
  return `${hours}時間${minutes}分`;
}

interface SessionStatsProps {
  totalFocusSessions: number;
  totalFocusSeconds: number;
  cycleFocusSessions: number;
  sessionsBeforeLongBreak: number;
  onResetTotals: () => void;
}

export default function SessionStats({
  totalFocusSessions,
  totalFocusSeconds,
  cycleFocusSessions,
  sessionsBeforeLongBreak,
  onResetTotals,
}: SessionStatsProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <Counter
        items={[
          { label: '集中セッション', value: `${totalFocusSessions}回` },
          { label: '集中時間', value: formatTotalTime(totalFocusSeconds) },
          {
            label: 'サイクル',
            value: `${cycleFocusSessions}/${sessionsBeforeLongBreak}`,
          },
        ]}
      />
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button variant="ghost" size="sm" onClick={onResetTotals}>
          累計をリセット
        </Button>
      </div>
    </div>
  );
}
