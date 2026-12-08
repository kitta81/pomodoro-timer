import { SoundProvider, Window } from '@bruceblay/materia-ui';
import PomodoroTimer from './components/PomodoroTimer';

export default function App() {
  return (
    <SoundProvider defaultEnabled>
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          justifyContent: 'center',
          padding: 16,
          background: 'linear-gradient(180deg, #000428 0%, #004e92 100%)',
        }}
      >
        <main
          style={{
            width: '100%',
            maxWidth: 560,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <Window>
            <h1 style={{ margin: 0, fontSize: '1.5rem' }}>ポモドーロタイマー</h1>
            <p style={{ margin: '8px 0 0' }}>
              FF7スタイルのフォーカスタイマー。ATBゲージがたまると Limit Break！
            </p>
          </Window>
          <PomodoroTimer />
          <p
            style={{
              color: '#ffffff',
              opacity: 0.7,
              fontSize: 12,
              textAlign: 'center',
              margin: 0,
            }}
          >
            Materia UI（非公式ファンメイド）を使用。Final Fantasy VII
            はスクウェア・エニックスの商標です。
          </p>
        </main>
      </div>
    </SoundProvider>
  );
}
