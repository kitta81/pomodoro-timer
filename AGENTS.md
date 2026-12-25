# AGENTS.md — ポモドーロタイマー 開発ハーネス

このリポジトリで作業するエージェント（および人間）は、作業を始める前にこのファイルを読み、ここに書かれたルールに従うこと。タスク別の詳しい手順は `docs/skills/` のスキル文書にあり、このファイルからリンクしている。

ルールを変更したいときは、このファイル自体をPRで変更する。口頭や会話だけの取り決めは、ここに反映されるまで正式なルールとして扱わない。

このリポジトリは todo-app のテンプレートから作られた。テンプレートとしての位置づけや、新しいアプリを起こす手順は todo-app の `docs/template.md` を参照（このリポジトリ自体はテンプレートではない）。

## プロジェクト概要

- React + Vite + TypeScript で作ったポモドーロタイマー。公開先は GitHub Pages（https://kitta81.github.io/pomodoro-timer/）
- UIライブラリは Materia UI（1997年版FF7のUIを再現したもの）。独自CSSファイルは持たない方針
- データはブラウザの localStorage に保存し、スキーマバージョンで管理する（現行 `SCHEMA_VERSION = 8`、設定と累計と日別履歴を保存。実行中のタイマー状態は保存しない）
- PWA 対応（vite-plugin-pwa、自動更新）
- バージョン管理と CHANGELOG 生成は release-please、デプロイは GitHub Actions から gh-pages ブランチへ自動

主なコマンド:

- `npm run dev` — 開発サーバー
- `npm run typecheck` — 型チェック（tsc）
- `npm test` — 単体テスト（Vitest + React Testing Library）
- `npm run test:coverage` — カバレッジ付きテスト（ゲート判定はこの終了コードで行う）
- `npm run lint` — ESLint
- `npm run test:e2e` — E2Eテスト（Playwright）
- `npm run build` — ビルド

## 仕様と設計

- 機能仕様の正は [docs/spec.md](docs/spec.md)、設計の正は [docs/design.md](docs/design.md) とする。レビューでは、この2文書との不整合も指摘・修正の対象になる
- 仕様が変わる PR では、同じ PR で spec.md と design.md の該当箇所を更新すること。文書を更新しないまま仕様変更だけをマージしない
- 実装と文書が食い違うことに気づいたら、勝手にどちらへも寄せず、まず Issue でどちらが正しいかを確認する

## 作業の進め方

1. 作業は必ず Issue から始める。必要なタスクが見つかったら随時 Issue を追加する
2. main から作業ブランチを切り、PR を作る。main へ直接コミットしない（ブランチ保護で禁止されている）
3. PR には対応する Issue を `Closes #n` で紐付ける
4. CI（型チェック・Lint・カバレッジ付きテスト・ビルド・E2E・CodeQL・npm audit）が全て成功し、レビュー対応が終わってからマージする。マージは承認なしで行う。条件は CI全て成功・Gemini指摘の未resolveゼロ。条件を満たさないものはマージせず止まって報告する
5. マージ後はデプロイ（GitHub Pages）の成功まで確認する

詳しい手順はスキル文書を参照:

- 機能追加: [docs/skills/feature-development.md](docs/skills/feature-development.md)
- レビュー対応: [docs/skills/review-response.md](docs/skills/review-response.md)
- リリース: [docs/skills/release.md](docs/skills/release.md)
- 振り返り: [docs/skills/retrospective.md](docs/skills/retrospective.md)

仕様・設計の文書:

- 機能仕様書: [docs/spec.md](docs/spec.md)
- 設計書: [docs/design.md](docs/design.md)

## コーディング規約

- TypeScript strict 前提。`any` は使わない（レビューでも指摘対象。`.gemini/styleguide.md` 参照）
- ESLint / Prettier の設定に従う。設定ファイル自体も TypeScript（`eslint.config.ts`）。リポジトリ内に `.js` / `.jsx` のソースファイルを置かない
- React の状態更新はイミュータブルに行う
- アクセシビリティを意識し、対話要素には `aria-label` 等の適切な属性を付ける

## ファイル配置

- `src/` 直下に置くのはエントリポイント（`main.tsx`、`App.tsx`）とテスト補助のみ。それ以外のファイルは役割ごとのフォルダに置く
- 型定義・純粋な計算・永続化は `src/domain/`（型は `types.ts`、計算は `logic.ts`、永続化は `storage.ts`）
- 外部サービスへの接続基盤（API クライアント等）は `src/lib/`
- 状態管理のカスタムフックは `src/hooks/`
- 画面部品（コンポーネント）は `src/components/`
- テストは対象モジュールの隣に同居させる（例: `src/domain/logic.test.ts`）
- CI 等の自動化スクリプトは `scripts/` に置く（アプリ本体のコードではないため `src/` には入れない。ロジック部分は純粋関数に切り出して単体テストを同居させる）

## テスト要件

- 新機能・変更には対応する単体テストを追加する
- カバレッジの閾値は全項目90%（`vite.config.ts` の thresholds）。ゲートを下げて通すことはしない
- ゲートの合否は `npm run test:coverage` の終了コードで判定する（出力をパイプすると終了コードが隠れるため、パイプせずに実行する）
- テストで `userEvent` を使うときは `userEvent.setup()` で生成する方式に統一する
- E2E（Playwright）は CI で実行される。ローカル環境でブラウザが用意できない場合は、CI の結果をもって確認とする

### TDD（テスト駆動開発）

テストは「受け入れ条件＝仕様」の表れとして、実装より先に書く。対象範囲と進め方は次のとおり。

**TDD必須の対象**

- ロジック系の機能追加（状態遷移、計算、並び替え・絞り込み等の振る舞い）
- スキーマ移行（新形式の型定義のみを先に作成した上で移行テストを書き、旧形式フィクスチャで Red を確認する）
- バグ修正（必ず再現テストを先に書き、バグがある状態で失敗することを確認してから直す）

**TDD対象外**

- UIレイアウト・見た目の変更（配置、余白、折り畳みやアイコン化など）。こちらは実装後にスモークテストや表示確認で代替してよい

**進め方**

1. Issue に受け入れ条件を明記する（テストの設計はここから導く）
2. テストだけを書いたコミット（`test:` プレフィックス）で Red（テストが失敗する状態）を確認する
3. Red の記録（どのテストがどう失敗したか）を PR 本文に残す
4. 実装して Green（テストを通す）。コミットはテストのコミットより後に積む
5. 振る舞いを変えずにリファクタリングし、テストが通り続けることを確認する

**テストの書き方**

- テストは仕様（受け入れ条件）を表すものにする。内部実装の詳細（関数名、状態の持ち方、呼び出し順など）に依存させない
- 1テスト1仕様を基本とし、テスト名は仕様が読める文にする

## コミット規約

- コミットメッセージには種別プレフィックスが必須: `feat:`（新機能）、`fix:`（修正）、`test:`（テストのみの変更。TDD のテスト先行コミットはこれ）、`docs:`（文書）、`ci:`（CI/ワークフロー）、`chore:`（雑務）など。release-please がバージョンと CHANGELOG の生成に使う
- コミットメッセージは日本語で、変更の意図が分かるように書く
- `Co-authored-by: Muse` は付けない
- PR 本文には対応する Issue を `Closes #n` の形で含める

## スキーマ変更の作法

保存データの形式を変えるときは、次の全てを行うこと。

1. `SCHEMA_VERSION` を上げる
2. 旧バージョンのデータを読んだときに新形式へ自動移行する処理を入れる（既存ユーザーのデータを壊さない）
3. 移行の単体テストを追加する（旧形式のフィクスチャ → 新形式の期待値）

## UI の方針

- Materia UI のコンポーネントと FF7 風デザインに合わせる。自前 CSS ファイルを増やさない（レイアウトはインラインスタイルで最小限に組む）
- スマホ表示を壊さない: ボタンはタップしやすい大きさを保ち、画面幅で潰れたり見切れたりしないよう、折り返し前提で組む
- Materia UI の Select はネイティブ popover で選択肢を描画するため、テストでの扱いに注意が必要（詳細は [docs/design.md](docs/design.md) §4 と [docs/skills/feature-development.md](docs/skills/feature-development.md) 参照）

## レビュー対応の原則

- レビュー指摘（Gemini Code Assist を含む）には、全件コメントで返信し、resolve する。必要に応じて修正も行う
- 指摘が正しいかどうかは鵜呑みにせず、CI結果・ローカル実行・公式情報などの証拠で判断する。AIレビューにはもっともらしい誤検知も混ざる
- 手順の詳細は [docs/skills/review-response.md](docs/skills/review-response.md) を参照

## タスク完了時の振り返り

- 各タスク（PR単位）の完了時に、実施者（Muse）は振り返りを行う。マージ前の仕上げとして行うのが基本
- 振り返りは KPT 形式で残す: Keep（うまくいったので続けること）、Problem（困ったこと・うまくいかなかったこと）、Try（次に試すこと）
- Try は必ず1つ以上出し、次回実行できる具体的な行動にすること。Problem が特になくても、改善の実験として Try を1つ以上出す
- 観点: 手順書の不足・誤り／ツールの癖や環境固有の注意点／レビュー誤検知のパターン／テストの穴／想定外の失敗とその対処／うまくいった進め方
- 学びがあれば `AGENTS.md` / `docs/skills/` を更新して還元する。小さな改善は同じPRに含めてよい。大きな変更は別Issue/PRにする
- 1回限りの事象はルール化しない。再発しそうなものだけを残す
- 振り返りの結果（学びがなかった場合もその旨）は、PR本文に「振り返り」の節として KPT 形式で短く残す。PRを伴わないタスクではIssueコメントに同じ形式で残す
- 手順の詳細は [docs/skills/retrospective.md](docs/skills/retrospective.md) を参照

## リリース方針

- リリースは release-please が自動で作るリリースPR経由で行う。手動でバージョンを上げたりタグを打ったりしない
- release-please は既定の `GITHUB_TOKEN` で動作する（専用 GitHub App の秘密鍵やシークレット登録は不要）。前提として、リポジトリ設定「Allow GitHub Actions to create and approve pull requests」が有効である必要がある。`GITHUB_TOKEN` で作られたリリースPRでは CI が自動起動しないため、リリース自動マージ側が `GITHUB_TOKEN` ではない認証情報（kitta81-muse の PAT）で空コミットを push して CI を起動する（`GITHUB_TOKEN` による push では CI は起動しない）
- リリースPRは CI が全て成功し、未resolveのGeminiスレッドがなければ、承認なしでマージする（自動マージ。cron: release-auto-merge が担当する）
- 手順の詳細は [docs/skills/release.md](docs/skills/release.md) を参照

## その他

- Gemini Code Assist のレビュー観点は `.gemini/styleguide.md` に定義されている。このファイルの規約と矛盾しないよう、両方を揃えて更新すること
- アカウント作成が必要な外部サービス連携（エラー監視、バックエンド等）は、ユーザーの判断を仰いでから進める
