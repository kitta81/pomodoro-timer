import {
  Button,
  Gauge,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useSound,
  Window,
} from '@bruceblay/materia-ui';
import { formatTime, phaseLabel } from '../domain/logic';
import { usePomodoro } from '../hooks/usePomodoro';
import LimitBreakOverlay from './LimitBreakOverlay';
import SessionStats from './SessionStats';

const FOCUS_OPTIONS = [15, 25, 30, 45, 50, 60];
const SHORT_BREAK_OPTIONS = [5, 10, 15];
const LONG_BREAK_OPTIONS = [15, 20, 30];
const CYCLE_OPTIONS = [2, 3, 4, 5];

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
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span>{label}</span>
      <Select
        value={String(value)}
        onValueChange={(v) => {
          if (v !== null) {
            onChange(Number(v));
          }
        }}
      >
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={String(option)}>
              {option}
              {unit}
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
    elapsed,
    duration,
    start,
    pause,
    reset,
    skip,
    dismissLimitBreak,
    updateSettings,
    resetTotals,
  } = usePomodoro();
  const { enabled: soundEnabled, setEnabled: setSoundEnabled } = useSound();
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
            {running ? '一時停止' : 'スタート'}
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
            gridTemplateColumns: '1fr 1fr',
            gap: 12,
          }}
        >
          <DurationSelect
            label="集中時間"
            value={settings.focusMinutes}
            options={FOCUS_OPTIONS}
            unit="分"
            onChange={(v) => updateSettings({ focusMinutes: v })}
          />
          <DurationSelect
            label="休憩時間"
            value={settings.shortBreakMinutes}
            options={SHORT_BREAK_OPTIONS}
            unit="分"
            onChange={(v) => updateSettings({ shortBreakMinutes: v })}
          />
          <DurationSelect
            label="長い休憩時間"
            value={settings.longBreakMinutes}
            options={LONG_BREAK_OPTIONS}
            unit="分"
            onChange={(v) => updateSettings({ longBreakMinutes: v })}
          />
          <DurationSelect
            label="長い休憩までの回数"
            value={settings.sessionsBeforeLongBreak}
            options={CYCLE_OPTIONS}
            unit="回"
            onChange={(v) => updateSettings({ sessionsBeforeLongBreak: v })}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
          <Button variant="ghost" size="sm" onClick={() => setSoundEnabled(!soundEnabled)}>
            {soundEnabled ? '効果音: オン' : '効果音: オフ'}
          </Button>
        </div>
      </Window>

      <SessionStats
        totalFocusSessions={state.totalFocusSessions}
        totalFocusSeconds={state.totalFocusSeconds}
        cycleFocusSessions={state.cycleFocusSessions}
        sessionsBeforeLongBreak={settings.sessionsBeforeLongBreak}
        onResetTotals={resetTotals}
      />

      <LimitBreakOverlay open={state.limitBreak} onClose={dismissLimitBreak} />
    </div>
  );
}
