import { Chart } from '@bruceblay/materia-ui';
import {
  HISTORY_GRAPH_DAYS,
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

/** 過去7日分の集中セッション数を棒グラフで表示する */
export default function SessionHistoryChart({ history, today = new Date() }: SessionHistoryChartProps) {
  const days = lastNDays(history, HISTORY_GRAPH_DAYS, toDateString(today));
  return (
    <Chart
      title="セッション"
      data={days.map((day) => ({
        label: `${shortDateLabel(day.date)} ${weekdayLabel(day.date)}`,
        value: day.sessions,
      }))}
    />
  );
}
