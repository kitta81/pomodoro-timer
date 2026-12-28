# ポモドーロタイマー 設計書

この文書は、ポモドーロタイマーの設計・構成の「正」である。機能の振る舞いについては [spec.md](spec.md)、開発のルールと手順については [AGENTS.md](../AGENTS.md) と [docs/skills/](skills/) を参照。

## 1. 全体構成

- シングルページアプリケーション（SPA）。ビルド成果物は静的ファイルのみで、GitHub Pages（`/pomodoro-timer/`）から配信される。バックエンドは無く、データはブラウザの localStorage にのみ保存する
- 技術構成: React 19 + Vite 8 + TypeScript（strict）。UI ライブラリは Materia UI（`@bruceblay/materia-ui` v0.1.2）で、1997年版『ファイナルファンタジーVII』のUIを再現する。独自 CSS ファイルは持たず、レイアウトはインラインスタイルで最小限に組む
- Materia UI は非公式のファンメイドライブラリ（FF7 はスクウェア・エニックスの商標）であることを README と画面下部に明記する

## 2. 主要モジュールと責務

アプリ本体は責務ごとにモジュール分割されている。

| ファイル                                 | 主な要素                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 責務                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/domain/types.ts`                    | `Phase` / `TimerStatus` / `TimerSettings` / `SoundSettings` / `HistoryDay` / `PomodoroState` / `PersistedPomodoro`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | タイマーの状態と保存データの形の定義、既定の設定値                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `src/domain/logic.ts`                    | `createTimer` / `tick` / `advancePhase` / `skipPhase` / `startTimer` / `pauseTimer` / `resetTimer` / `formatTime` / `phaseLabel` / `phaseDurationSeconds` / `elapsedSeconds`                                                                                                                                                                                                                                                                                                                                                                                                                                                                | タイマーの状態遷移と表示用の計算。すべて純粋関数                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src/domain/history.ts`                  | `toDateString` / `shortDateLabel` / `weekdayLabel` / `recordFocusSession` / `recordBreakSession` / `todayBreakSeconds` / `monthlyBreakSeconds` / `monthlyBreakSessions` / `averageBreakSeconds` / `medianFocusSeconds` / `recordFocusSessionMinute` / `emptyFocusSessionMinuteCounts` / `migrateLegacyHistory` / `todayFocusSeconds` / `todaySessions` / `weeklyFocusSeconds` / `weeklyDailyAverageFocusSeconds` / `weeklyFocusChangePercent` / `monthlyFocusSeconds` / `monthlySessions` / `weekdayFocusSeconds` / `lastNDays` / `historyToCsv` / `isValidHistory` / `HISTORY_RETENTION_DAYS` / `HISTORY_GRAPH_DAYS` / `WEEKLY_TOTAL_DAYS` | 日別のセッション履歴の記録と集計。すべて純粋関数                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src/domain/storage.ts`                  | `loadPersisted` / `savePersisted` / `migrateV1` / `migrateV2` / `migrateV3` / `migrateV4` / `migrateV5` / `migrateV6` / `migrateV7` / `migrateV8`（内部）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | localStorage との読み書き、保存データの検証、v1〜v8 から v9 への移行。壊れたデータは既定値で読み込む                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/hooks/usePomodoro.ts`               | `usePomodoro`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | タイマーの状態管理。1秒ごとの進行、効果音の再生、タブタイトルの更新、設定と累計とサウンドと日別履歴の永続化を担う                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/components/PomodoroTimer.tsx`       | `PomodoroTimer` / `DurationSelect`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | タイマー画面。残り時間、ATB ゲージ、操作ボタン、時間設定のドロップダウン、ブレイクプリセット（5／10／15分のボタン。`SHORT_BREAK_OPTIONS` を使い `updateSettings` 経由で更新）、サウンドのオン・オフとボリュームスライダー、統計と履歴グラフの組み立て                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `src/components/SessionHistoryChart.tsx` | `SessionHistoryChart`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 過去7日分の集中セッション数の棒グラフ（Materia UI の Chart）と、履歴CSV（`historyToCsv`）のダウンロードボタン（履歴が空のときは無効）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `src/components/LimitBreakOverlay.tsx`   | `LimitBreakOverlay`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 集中セッション完了時の Limit Break 演出（オーバーレイ表示）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `src/components/SessionStats.tsx`        | `SessionStats` / `formatTotalTime`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 累計の集中セッション数・集中時間・今日の集中時間の合計・今日の休憩時間の合計・週間合計・直近7日間の1日平均・今週の休憩回数・今週の休憩時間合計・集中時間の前週比（直近7日合計とその前7日合計の増減率。前週0で直近ありはnullで「---」表示）・月間合計・セッション回数の月間合計・休憩時間の月間合計・休憩回数の月間合計・休憩セッションの平均時間（保持履歴の休憩時間合計÷休憩回数、分単位で四捨五入）・曜日別の集中時間合計・最長集中セッション・集中セッションの平均時間（累計集中時間÷累計セッション数、分単位で四捨五入。記録がなければ0）・集中セッションの中央値（分単位の回数分布から計算）・最短集中セッション・今日の目標に対する進捗・サイクルの表示と、累計リセットボタン |
| `src/App.tsx`                            | `App` コンポーネント                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 組み立て専用。`SoundProvider` で全体を囲み、ヘッダーと `PomodoroTimer` を並べる                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

- `src/main.tsx`: エントリポイント。Materia UI のスタイル（`@bruceblay/materia-ui/styles.css`）を読み込み、`App` を `React.StrictMode` で描画する
- テスト: `src/App.test.tsx`（画面を通した統合テスト）と、対象モジュールの隣に同居させた単体テスト（`src/domain/*.test.ts`、`src/hooks/*.test.tsx`、`src/components/*.test.tsx`）
- `e2e/`: E2E テスト（Playwright）

モジュールを追加・分割する場合は、この責務の境界に沿って分けること（配置ルールは [AGENTS.md](../AGENTS.md) の「ファイル配置」参照）。

## 3. 状態管理と永続化

- 状態管理は React の `useState` のみで行う（外部の状態管理ライブラリは使わない）
- タイマーの状態と操作は `src/hooks/usePomodoro.ts` に集約する。画面（App・コンポーネント）はフックが返す状態と操作関数だけを使う
- 実行中のタイマー状態（残り時間・フェーズ・動作状態）はセッション内のみで、localStorage には保存しない。再読み込みすると「集中」フェーズから始まる
- 設定と累計（集中セッション数・集中時間・最長・最短集中セッション・中央値の分布）とサウンド設定と日別履歴は localStorage に保存する。読み込みは起動時に一度だけ行い、変わるたびに `useEffect` で保存する
- 集中セッションの完了は `usePomodoro` が検知し（Limit Break の表示と同じタイミング）、`recordFocusSession` で当日の履歴に記録し、休憩の自然な完了（残り1秒からの遷移。スキップは除く）は `recordBreakSession` で当日の履歴に記録し、最長集中セッションは完了した長さとの大きい方へ、最短集中セッションは記録なし（0）ならその長さ、あれば小さい方へ更新し、中央値の分布（`recordFocusSessionMinute`、添字が分・値が回数・長さ121）へ完了した長さを記録する。スキップでは記録しない。トータルリセットでは累計と一緒に履歴と最長・最短集中セッションと中央値の分布も消す
- サウンド設定と1日の目標の変更はタイマーをリセットしない（目標は `updateDailyGoal` で別経路）。時間設定の変更だけがタイマーを「フォーカス」フェーズからやり直しにする（`usePomodoro` の `updateSettings` と `updateSound` で経路を分ける）
- サウンド設定は `usePomodoro` が持ち、`updateSound` が `useSound()` の `setEnabled` / `setVolume` を直接呼んで SoundProvider へ反映する（`useEffect` による同期はしない）。`App` は起動時の初期値だけを `loadPersisted()` から `SoundProvider` に渡す（`defaultEnabled` と `volume` は初期値専用のため、実行中の変更はセッターで直接行う）
- 保存処理は失敗しても例外を外へ出さない（容量超過などでもアプリを止めない）

### スキーマ移行の方式

- 保存データにはバージョン番号を持たせ、現行は v9（`SCHEMA_VERSION = 9`）。v3 では日別のセッション履歴を、v4 では1日の目標セッション数（`dailyGoalSessions`、タイマーをリセットしないため `settings` とは分離）を、v5 では最長集中セッション（`longestFocusSeconds`）を、v6 では日別履歴の休憩時間（`breakSeconds`）を、v7 では日別履歴の休憩回数（`breakSessions`）を、v8 では最短集中セッション（`shortestFocusSeconds`）を、v9 では中央値計算用の分単位の回数分布（`focusSessionMinuteCounts`、長さ121）を追加した
- 読み込みは `loadPersisted` に集約する。壊れた JSON・未知のバージョン・範囲外の設定値は既定値で読み込む（読み込めないデータがあってもタイマーは動く）。v1 のデータは `migrateV1` で、v2 のデータは `migrateV2` で、v3 のデータは `migrateV3` で、v4 のデータは `migrateV4` で、v5 のデータは `migrateV5` で、v6 のデータは `migrateV6` で、v7 のデータは `migrateV7` で、v8 のデータは `migrateV8` で v9 へ移行し、足りない項目は既定値を補う（v1 はサウンド設定と履歴と目標と最長・最短集中セッションと中央値の分布、v2 は履歴と目標と最長・最短集中セッションと中央値の分布、v3 は目標と最長・最短集中セッションと中央値の分布と履歴の休憩時間・休憩回数、v4 は最長・最短集中セッションと中央値の分布と履歴の休憩時間・休憩回数、v5 は最短集中セッションと中央値の分布と履歴の休憩時間・休憩回数、v6 は最短集中セッションと中央値の分布と履歴の休憩回数、v7 は最短集中セッションと中央値の分布、v8 は中央値の分布）。旧形式の履歴の変換は `history.ts` の `migrateLegacyHistory` が担う
- 形式を変えるときの作法（バージョン引き上げ・移行テスト）は [AGENTS.md](../AGENTS.md) の「スキーマ変更の作法」に従う

## 4. テスト構成

- 単体テスト: Vitest + React Testing Library（jsdom 環境）。画面を通した統合テストは `src/App.test.tsx`、純粋関数とフックとコンポーネントの単体テストは対象モジュールの隣に置く
  - 書き方の規約は [AGENTS.md](../AGENTS.md) の「テスト要件」と TDD の進め方に従う
- カバレッジ: v8 プロバイダで計測し、全項目（statements / branches / functions / lines）90% の閾値をゲートとする。対象は `src/` 配下で、エントリポイント・テスト補助・型定義ファイルは除外する
- E2E テスト: Playwright（Chromium）。ビルド＋プレビューサーバーに対して実行し、CI で回す

### Materia UI 固有のテスト上の注意

- Materia UI の Select はネイティブの popover で選択肢リストを描画する。jsdom では `showPopover()` が無く、リストは role 検索で拾えない。そのためテストでは `document.querySelector('[role="listbox"][aria-label="..."]')` でリストボックスを絞り、`within` で選択肢をテキスト検索してクリックする
- Materia UI のポップオーバーの終了アニメーションは `Element.getAnimations()` を呼ぶが、jsdom には実装が無い。`src/setupTests.ts` で空配列を返すスタブを用意している
- Materia UI のコンポーネントはクリック時に効果音を鳴らすことがある。テストでは `SoundProvider` を `defaultEnabled={false}` で囲み、音を無効化する
- Materia UI のピクセルフォントは漢字をカバーしない。漢字はフォールバックフォントで幅広に描画され、スマホでレイアウトが崩れるため、表示ラベルには漢字を使わない（カタカナ・英語・ひらがなにする）。フッターの注記など小さなセリフ体の文言は対象外
- Materia UI の Slider はキーボードで操作でき、矢印キーで step 分だけ値が変わる。テストでは `getByRole('slider', { name: 'ボリューム' })` でつまみを拾い、`fireEvent.keyDown` で ArrowRight / ArrowLeft を送って値の変化を確認する
- Materia UI の Chart は `role="img"`（aria-label はタイトル）で描画され、各バーは `role="meter"`（aria-label は日付ラベル、aria-valuenow は値）になる。テストでは `getByRole('img', { name: 'セッション' })` でグラフを拾い、`within` で絞って `getByRole('meter', { name: '12/6 Sun' })` のようにバーを確認する。日付ラベルはゼロ埋めなしの `M/D` に曜日（英語3文字、`weekdayLabel`）を併記した `M/D Sat` 形式のため、テストの名前指定もそれに合わせる。ATB ゲージも `meter` ロールのため、画面全体で `getByRole('meter')` を使うと複数ヒットする。ATB ゲージは名前 `'ATB'` で絞る
- Materia UI の Select トリガーには `min-width: 190px` がある。狭い列ではみ出すため、`DurationSelect` では `style={{ minWidth: 0, width: '100%' }}` で上書きする。設定グリッドは `repeat(auto-fit, minmax(200px, 1fr))` で、狭い画面では1列に折りたたむ
- 以上の注意点は `docs/skills/feature-development.md` にも記録する

## 5. CI/CD とリリース

| ワークフロー                           | トリガー                   | 内容                                                                                                                              |
| -------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| CI（`ci.yml`）                         | PR                         | npm audit（high 以上で失敗）、型チェック、Lint、カバレッジ付き単体テスト、ビルド、E2E。カバレッジレポートをアーティファクトに保存 |
| CodeQL（`codeql.yml`）                 | PR 等                      | 静的解析                                                                                                                          |
| PR プレビュー（`preview.yml`）         | PR                         | プレビューを gh-pages の `pr-preview` 配下へデプロイし、URL を PR にコメントする。PR クローズ時に削除                             |
| Deploy（`deploy.yml`）                 | main への push             | ビルドし、gh-pages ブランチへ配信する（`pr-preview` は保持）                                                                      |
| Release Please（`release-please.yml`） | main への push             | リリース PR の作成・更新                                                                                                          |
| Metrics（`metrics.yml`）               | main への push             | テスト数とカバレッジを計測し、metrics ブランチの履歴へ追記する（下記「テスト・カバレッジ履歴」参照）                              |
| Uptime（`uptime.yml`）                 | 30分間隔（schedule）・手動 | 公開サイトの死活監視。ダウン検知で Issue を自動作成し、復旧で自動クローズする（下記「死活監視」参照）                             |

- CI の Node バージョンは `.node-version` で固定し、各ワークフローは `node-version-file` でそれを参照する（正は `.node-version` の 22）
- 依存パッケージの更新は Dependabot が自動で PR を作る

### TypeScript のサイドバイサイド構成

TypeScript 7.0 にはコンパイラ API が無く（API は 7.1 で新設予定）、typescript-eslint が TS 7 系に未対応のため、通常の `typescript@^7` への更新では Lint が動かなくなる。そこで Microsoft 公式の回避策であるサイドバイサイド構成を採る。

- パッケージ名 `typescript` には互換パッケージ `@typescript/typescript6` を npm alias で入れる（`"typescript": "npm:@typescript/typescript6@^6.0.0"`）。typescript-eslint などコンパイラ API を使うツールは TS 6 の API を受け取る
- TypeScript 7 本体は `"@typescript/native": "npm:typescript@^7.0.2"` の alias で入れ、そちらが `tsc` バイナリを提供する（互換パッケージのバイナリは `tsc6` で競合しない）。`npm run typecheck` は TS 7 で動く
- Lint の構成（ESLint + typescript-eslint）は一切変えていない。暫定策は package.json の2行に閉じており、typescript-eslint が TS 7.1 以降の API に対応した時点で、alias を外して通常の `typescript@^7` に戻す（判定条件は typescript-eslint/typescript-eslint#10940 のクローズ＝対応リリースの公開）
- エディタ（VS Code）の TypeScript は TS 6 の言語サービスのままにする。これは意図した役割分担で、`.vscode/settings.json` の `typescript.tsdk` は `node_modules/@typescript/old/lib` を指している。互換パッケージ `@typescript/typescript6` は薄いラッパーで、`node_modules/typescript/lib` には API の再エクスポート（shim）はあるものの、VS Code が tsdk として必要とする `tsserver.js` が無い。言語サービスの実体は互換パッケージの依存である `@typescript/old`（実体は typescript@^6）配下にインストールされるため、tsdk はそちらを指定する。TS 7.0 にはエディタ向けの言語サービス（tsdk として使える `lib/typescript.js`）が無く、`@typescript/native` 側を tsdk に指定するとエディタの TS サポート自体が動かなくなるため、tsdk は切り替えない。型エラーの正は `npm run typecheck`（TS 7）とし、CI でも同じコマンドで検証する。TS 7 の言語サーバーは公式の Native Preview 拡張が別途提供しているが、必須ではないため導入していない
- Dependabot の扱い: ロックファイルには実パッケージ名（`typescript` の実体は `@typescript/typescript6`、`@typescript/native` の実体は `typescript` 7.0.2）で記録されるため対象として認識できる形式にはなっているが、実際に更新 PR が作られるかは次回の週次実行での確認待ち。作られない場合は手動でバージョンを追う

### テスト・カバレッジ履歴（metrics）

開発ダッシュボード（kitta81/todo-dev-dashboard）がテスト数とカバレッジの時系列グラフを描けるよう、計測結果を履歴として蓄積する仕組み。

- 保存先は専用ブランチ `metrics` の `metrics/history.json`（エントリの配列）。main のツリーにはシード用の初期ファイルだけを置き、以後の追記は metrics ブランチ側で行う
- エントリの形式は `{ date（ISO）, sha, tests（件数）, coverage: { statements, branches, functions, lines } | null, source }`。`source` は自動記録が `"ci"`、リリース時点の既知の値を手で入れたシードが `"release"`。カバレッジが不明な過去分は `coverage: null`
- Metrics ワークフローが main への push のたびに `scripts/metrics/record.mjs` を実行し、カバレッジ付きテストの結果からエントリを生成して追記する。追記ロジック（既存履歴の読み込み・重複 sha のスキップ・追記）は `scripts/metrics/history.mjs` の純粋関数に切り出し、単体テストで検証する
- metrics ブランチへの push は `GITHUB_TOKEN`（ワークフローに `contents: write` を明示）で行う。main のブランチ保護には触れない。トリガーは main への push のみに限定し、metrics ブランチへの push では発火しないため再帰しない
- テストが失敗したコミットは履歴に残さず、ワークフローを失敗として終了する（main の異常に気づけるようにするため）

### 死活監視（uptime）

公開サイトが落ちたことに気づけるよう、GitHub Actions の定期実行で死活監視する。

- 監視対象は公開サイト: ポモドーロタイマー（https://kitta81.github.io/pomodoro-timer/）のほか、todo-app、muse-showcase、todo-dev-dashboard（`scripts/uptime/check.mjs` の `SITES` で管理）
- Uptime ワークフローが30分間隔（`*/30 * * * *`）と手動実行（workflow_dispatch）で `scripts/uptime/run.mjs` を実行し、各サイトを curl で確認する。HTTP 200 のみを正常とし、200 以外または15秒のタイムアウトをダウンと判定する
- ダウン時: そのサイト用の open な Issue（ラベル `uptime`、タイトルにサイトの URL を含む形式で照合）が無ければ新規作成する。既にあれば何もしない（重複を作らない）
- 復旧時: そのサイト用の open な Issue があれば、復旧コメントを付けてクローズする
- 判定と Issue の要否決定は `scripts/uptime/check.mjs` の純粋関数に切り出し、単体テストで検証する。Issue の読み書きは `GITHUB_TOKEN`（ワークフローに `issues: write` を明示）で行う
- 制約: GitHub の schedule は混雑時に数分遅れたり、まれにスキップされることがある。通知は Issue 経由のメールになる

### リリース

- バージョンと CHANGELOG は release-please がコミットの種別プレフィックスから生成する。手動でバージョンを上げたりタグを打ったりしない
- release-please は既定の `GITHUB_TOKEN` で動作する（専用 GitHub App の秘密鍵やシークレット登録は不要）。前提として、リポジトリ設定「Allow GitHub Actions to create and approve pull requests」が有効である必要がある。`GITHUB_TOKEN` で作られたリリース PR では CI が自動起動しないため、リリース自動マージ側が `GITHUB_TOKEN` ではない認証情報（kitta81-muse の PAT）で空コミットを push して CI を起動する（`GITHUB_TOKEN` による push では CI は起動しない）
- リリース PR のマージはユーザーの承認後に行う。マージされると GitHub Release とタグが作られ、Deploy によって本番へ反映される

## 6. AI レビュー（Gemini Code Assist）の位置づけ

- PR には Gemini Code Assist による自動レビューが付く。レビューの観点は `.gemini/styleguide.md` に定義し、仕様・設計との不整合も指摘対象に含める
- AI レビューの指摘は鵜呑みにせず、証拠（CI 結果・ローカル実行・公式情報）で正しさを判断してから対応する。対応手順は [docs/skills/review-response.md](skills/review-response.md) 参照
- 開発ハーネス（AGENTS.md と docs/skills/ の手順書群）が、人間とエージェント共通の作業ルールである。各タスクの完了時には振り返りを行い、学びをハーネスへ還元する（[docs/skills/retrospective.md](skills/retrospective.md)）
- AGENTS.md はテンプレート利用に備え、各節を汎用／固有に分類している（AGENTS.md の「テンプレートとしての構成」）。新しいアプリでは固有部分だけを差し替える
- 他の AI ツール向けの入口として `CLAUDE.md` と `.cursor/rules/agents.mdc` を置くが、内容は AGENTS.md と docs/skills/ への案内のみとし、ルールの二重管理を避ける
- Issue と PR の型は `.github/ISSUE_TEMPLATE/` と `.github/pull_request_template.md` に置く。Issue には受け入れ条件の欄を必須として含め、PR には変更概要・テスト結果・振り返りの欄を用意して、記録の形式を揃える

## 7. バックエンドとエラー監視について

- このアプリはバックエンドを持たない。Supabase 同期や Sentry 監視は使わない（テンプレートから引き継いだ同期層・監視層は削除済み）
- 将来バックエンドやエラー監視が必要になった場合は、その時点で設計を決め、Issue で方針を確認してから導入する

## 8. テンプレートとしての利用

このリポジトリは、todo-app のテンプレートから作られた。テンプレートとしての位置づけや、新しいアプリを起こす手順は todo-app の [docs/template.md](https://github.com/kitta81/todo-app/blob/main/docs/template.md) を参照。
