# ポモドーロタイマー

1997年版『ファイナルファンタジーVII』のUIを再現した Materia UI で作った、FF7風のポモドーロタイマー。集中時間の進行を ATB ゲージ風に表示し、集中セッションが終わると Limit Break 演出が出ます。

公開サイト: https://kitta81.github.io/pomodoro-timer/

## 機能

- 集中25分／休憩5分のポモドーロタイマー（時間は変更可能）
- ATB ゲージ風の進行表示（残り時間をゲージに表示）
- 集中セッション完了時の Limit Break 演出と効果音
- セッション数と集中時間の記録（localStorage に保存）
- PWA（ホーム画面に追加可能）

## 開発ルール

開発の進め方・規約は [AGENTS.md](AGENTS.md) にまとめています。作業前に必ず目を通してください。タスク別の手順書は [docs/skills/](docs/skills/) にあります。

## 開発

最初に依存関係をインストールしてください。

- `npm ci` — 依存関係のインストール（初回のみ）
- `npm run dev` — 開発サーバー
- `npm run typecheck` — 型チェック（tsc）
- `npm test` — テスト（Vitest + React Testing Library）
- `npm run test:coverage` — カバレッジ付きテスト
- `npm run build` — ビルド（`dist/` に出力）
- `npm run test:e2e` — E2Eテスト（Playwright、要ブラウザ）

## リリース

- バージョン管理と変更履歴（CHANGELOG）の生成には release-please を使用する
- コミットメッセージの先頭に `feat:`（新機能）、`fix:`（修正）などの種別を付けると、バージョン番号と変更履歴に反映される

## CI/CD

- PR 作成時：GitHub Actions（CI）が型チェック・Lint・カバレッジ付きテスト・ビルド・E2Eテストを実行し、カバレッジレポートをアーティファクトに保存
- PR 作成時：プレビュー環境が自動で用意され、確認用URLがPRにコメントされる
- main へのマージ時：GitHub Pages（gh-pages ブランチ）へ自動デプロイ

## 備考

- Materia UI は非公式のファンメイドライブラリです。Final Fantasy VII はスクウェア・エニックスの商標です。
