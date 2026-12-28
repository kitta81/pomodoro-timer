import {
  Button,
  Gauge,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  Window,
} from '@bruceblay/materia-ui';
import { formatTime, phaseLabel } from '../domain/logic';
import { usePomodoro } from '../hooks/usePomodoro';
import LimitBreakOverlay from './LimitBreakOverlay';
import SessionHistoryChart from './SessionHistoryChart';
import SessionStats from './SessionStats';

const FOCUS_OPTIONS = [15, 25, 30, 45, 50, 60];
const SHORT_BREAK_OPTIONS = [5, 10, 15];
const LONG_BREAK_OPTIONS = [15, 20, 30];
const CYCLE_OPTIONS = [2, 3, 4, 5];
const DAILY_GOAL_OPTIONS = [2, 4, 6, 8, 10, 12];

function DurationSelect({
  label,
  value,
  options,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  options: number[];
  unit: string;
  onChange: (value: number) => void;
}) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
      <span>{label}</span>
      <Select
        value={String(value)}
        onValueChange={(v) => {
          if (v !== null) {
            onChange(Number(v));
          }
        }}
      >
        {/* Materia UI のトリガーは min-width: 190px のため、狭い列ではみ出す。幅100%・最小幅0で上書きする */}
        <SelectTrigger aria-label={label} style={{ minWidth: 0, width: '100%' }}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={String(option)}>
              {`${option}${unit ? ` ${unit}` : ''}`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

export default function PomodoroTimer() {
  const {
    state,
    settings,
    sound,
    todayFocusSeconds,
    todayBreakSeconds,
    todaySessions,
    dailyGoalSessions,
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
    weekdayFocusSeconds,
    history,
    elapsed,
    duration,
    start,
    pause,
    reset,
    skip,
    dismissLimitBreak,
    updateSettings,
    updateSound,
    updateDailyGoal,
    resetTotals,
  } = usePomodoro();
  const running = state.status === 'running';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Window>
        <p style={{ margin: 0, fontSize: '1.25rem' }}>{phaseLabel(state.phase)}</p>
        <p aria-label="残り時間" style={{ margin: '8px 0', fontSize: '3rem' }}>
          {formatTime(state.remainingSeconds)}
        </p>
        <Gauge
          variant="atb"
          value={elapsed}
          max={duration}
          label="ATB"
          valueText={formatTime(state.remainingSeconds)}
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
          <Button size="lg" onClick={running ? pause : start}>
            {running ? 'ポーズ' : 'スタート'}
          </Button>
          <Button onClick={reset}>リセット</Button>
          <Button variant="ghost" onClick={skip}>
            スキップ
          </Button>
        </div>
      </Window>

      <Window>
        <div
          style={{
            display: 'grid',
            // 狭い画面では1列に折りたたむ（2列固定だと Select がはみ出す）
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 12,
          }}
        >
          <DurationSelect
            label="フォーカス"
            value={settings.focusMinutes}
            options={FOCUS_OPTIONS}
            unit="min"
            onChange={(v) => updateSettings({ focusMinutes: v })}
          />
          <DurationSelect
            label="ブレイク"
            value={settings.shortBreakMinutes}
            options={SHORT_BREAK_OPTIONS}
            unit="min"
            onChange={(v) => updateSettings({ shortBreakMinutes: v })}
          />
          <DurationSelect
            label="ロングブレイク"
            value={settings.longBreakMinutes}
            options={LONG_BREAK_OPTIONS}
            unit="min"
            onChange={(v) => updateSettings({ longBreakMinutes: v })}
          />
          <DurationSelect
            label="1ニチノモクヒョウ"
            value={dailyGoalSessions}
            options={DAILY_GOAL_OPTIONS}
            unit=""
            onChange={updateDailyGoal}
          />
          <DurationSelect
            label="ロングブレイクまで"
            value={settings.sessionsBeforeLongBreak}
            options={CYCLE_OPTIONS}
            unit=""
            onChange={(v) => updateSettings({ sessionsBeforeLongBreak: v })}
          />
        </div>
        <div
          role="group"
          aria-label="ブレイクプリセット"
          style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, flexWrap: 'wrap' }}
        >
          <span>ブレイクプリセット</span>
          {SHORT_BREAK_OPTIONS.map((minutes) => (
            <Button
              key={minutes}
              variant={settings.shortBreakMinutes === minutes ? 'window' : 'ghost'}
              size="sm"
              aria-label={`ブレイク ${minutes} min`}
              aria-pressed={settings.shortBreakMinutes === minutes}
              onClick={() => updateSettings({ shortBreakMinutes: minutes })}
            >
              {`${minutes} min`}
            </Button>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>サウンド</span>
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={sound.enabled}
              onClick={() => updateSound({ enabled: !sound.enabled })}
            >
              {sound.enabled ? 'サウンド: オン' : 'サウンド: オフ'}
            </Button>
          </div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>ボリューム</span>
              <span>{`${sound.volume}%`}</span>
            </span>
            <Slider
              value={sound.volume}
              min={0}
              max={100}
              step={5}
              aria-label="ボリューム"
              onValueChange={(v) => updateSound({ volume: v })}
            />
          </label>
        </div>
      </Window>

      <SessionStats
        totalFocusSessions={state.totalFocusSessions}
        totalFocusSeconds={state.totalFocusSeconds}
        todayFocusSeconds={todayFocusSeconds}
        todayBreakSeconds={todayBreakSeconds}
        weeklyFocusSeconds={weeklyFocusSeconds}
        weeklyDailyAverageFocusSeconds={weeklyDailyAverageFocusSeconds}
        weeklyBreakSessions={weeklyBreakSessions}
        weeklyBreakSeconds={weeklyBreakSeconds}
        weeklyFocusChangePercent={weeklyFocusChangePercent}
        monthlyFocusSeconds={monthlyFocusSeconds}
        longestFocusSeconds={longestFocusSeconds}
        shortestFocusSeconds={shortestFocusSeconds}
        medianFocusSeconds={medianFocusSeconds}
        monthlySessions={monthlySessions}
        monthlyBreakSeconds={monthlyBreakSeconds}
        monthlyBreakSessions={monthlyBreakSessions}
        averageBreakSeconds={averageBreakSeconds}
        weekdayFocusSeconds={weekdayFocusSeconds}
        cycleFocusSessions={state.cycleFocusSessions}
        todaySessions={todaySessions}
        dailyGoalSessions={dailyGoalSessions}
        sessionsBeforeLongBreak={settings.sessionsBeforeLongBreak}
        onResetTotals={resetTotals}
      />

      <SessionHistoryChart history={history} />

      <LimitBreakOverlay open={state.limitBreak} onClose={dismissLimitBreak} />
    </div>
  );
}
