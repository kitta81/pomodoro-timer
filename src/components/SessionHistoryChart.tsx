import { Button, Chart } from '@bruceblay/materia-ui';
import {
  HISTORY_GRAPH_DAYS,
  historyToCsv,
  lastNDays,
  shortDateLabel,
  toDateString,
  weekdayLabel,
  type HistoryDay,
} from '../domain/history';

interface SessionHistoryChartProps {
  history: HistoryDay[];
  /** グラフの最終日（既定は今日）。テストで日付を固定するために使う */
  today?: Date;
}

/** 履歴をCSVファイルとしてダウンロードする */
function downloadHistoryCsv(history: HistoryDay[]): void {
  const blob = new Blob([historyToCsv(history)], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pomodoro-history.csv';
  // DOM に追加しないとダウンロードが始まらないブラウザがあるため一時的に追加する
  document.body.appendChild(a);
  a.click();
  a.remove();
  // ダウンロード開始前に解放されないよう、少し遅らせて解放する
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

/** 過去7日分の集中セッション数を棒グラフで表示し、履歴のCSVダウンロードも提供する */
export default function SessionHistoryChart({
  history,
  today = new Date(),
}: SessionHistoryChartProps) {
  const days = lastNDays(history, HISTORY_GRAPH_DAYS, toDateString(today));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <Chart
        title="セッション"
        data={days.map((day) => ({
          label: `${shortDateLabel(day.date)} ${weekdayLabel(day.date)}`,
          value: day.sessions,
        }))}
      />
      <div>
        <Button
          variant="ghost"
          size="sm"
          disabled={history.length === 0}
          onClick={() => downloadHistoryCsv(history)}
        >
          CSVダウンロード
        </Button>
      </div>
    </div>
  );
}
