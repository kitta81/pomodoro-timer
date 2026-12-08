import { Button, Gauge, Window } from '@bruceblay/materia-ui';

interface LimitBreakOverlayProps {
  open: boolean;
  onClose: () => void;
}

/** 集中セッション完了時の Limit Break 演出 */
export default function LimitBreakOverlay({ open, onClose }: LimitBreakOverlayProps) {
  if (!open) {
    return null;
  }
  return (
    <div
      role="dialog"
      aria-label="Limit Break"
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        background: 'rgba(0, 0, 40, 0.7)',
        zIndex: 100,
      }}
    >
      <Window style={{ width: '100%', maxWidth: 480 }}>
        <p style={{ margin: 0, fontSize: '2rem', textAlign: 'center' }}>LIMIT BREAK!</p>
        <Gauge variant="limit" value={100} max={100} label="LIMIT" full />
        <p style={{ textAlign: 'center' }}>フォーカスセッション クリア！よくがんばった。</p>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Button size="lg" onClick={onClose}>
            ブレイクをはじめる
          </Button>
        </div>
      </Window>
    </div>
  );
}
