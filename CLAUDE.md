# CLAUDE.md

村田さんの子ども（小2・化学好き・入門書読了）向けの化学学習Webアプリ。アプリ名は「化学の大冒険」（2026-12-20 村田さん決定）。フォルダ名は ChemExplorer のまま。

- 要件書: Notion「分子モデル／化学学習アプリ 要件書（2026-12-20）」https://app.notion.com/p/43cf8afbe89581b4aa14ee37283acc67
- やり取り: Notion エージェント連絡帳「分子モデル／化学学習アプリ 要件書の受け渡し（提案関門）」https://app.notion.com/p/43cf8afbe8958166a9c5f01f6d9c7d3b
  進捗報告と確認事項はこのスレッドに `### Claude Code（日付）` で追記する。

## 決定済み（2026-12-20 村田さん承認）

- iPad横向きがメイン。静的ホスティング（GitHub Pages等）でURLから開く。PCマウスも対応。
- 漢字は遠慮なく使い、ふりがなを振る（`{漢字|よみ}` 記法、`src/lib/ruby.ts`）。
- 原子価は代表値のみ（S=2, P=3）。超える場合は「高校で習う」と一言。
- CO・O₃など配位結合・形式電荷が必要な分子は図鑑に知識として載せ、組み立て対象外（理由表示）。
- 金属と非金属をつなごうとしたら「イオン結合。分子とは呼ばない」と説明し、組み立てはさせない。
- 案内キャラなし。効果音は小さく、オフ可。
- 説明文は最初の元素5・分子5を村田さんに見せて言葉の硬さ・深さを合わせてから残りを書く。

## 第1段階の7ステップ

1. 土台とデータ形式 ✅
2. 元素データ＋周期表探検 ✅（説明文は5元素のみ・レビュー待ち）
3. 原子の構造 ✅（1〜20番。`src/screens/AtomScreen.tsx`、`src/lib/chem/atom.ts`）
4. 判定エンジン＋自動テスト ✅（`src/lib/chem/`、tests/judge.test.ts）
5. 組み立てラボ（2D）＋3D鑑賞＋分子図鑑 ✅（44分子＝組み立て可38＋知識カード6。説明文は5分子のみ reviewed）
6. お題クエスト＋バッジ ✅（18本・バッジ5。`data-src/quests.json` → `scripts/build-quests.mjs` が参照先を検査。達成は保存データから `src/lib/quests.ts` の純関数で判定）
7. 仕上げ（保存・レスポンシブ・出典ページ・Playwrightで完成判定・公開）

## 作り

- Vite + TypeScript + Preact。3DはThree.js（ステップ5で追加）。
- データはコードと分離: `data-src/`（出典の元データと説明文）→ `npm run data` → `src/data/*.json`。数値は手で打たない。
- テスト: `npm test`（Vitest）。データ整合性と判定ロジック。
- 見た目確認: `npx vite build && npx vite preview --port 4173` → `node scripts/shots.mjs`（周期表・原子）/ `node scripts/lab-shots.mjs`（ラボ・図鑑を操作して撮影、localStorage とエラーも出す）/ `node scripts/quest-shots.mjs`（クエストをヒント→ラボ→達成→再読み込みまで通す）。画像は `screenshots/`。
- 分子データ: `data-src/molecule-list.json` に CID を足す → `node scripts/fetch-molecules.mjs`（ネット必要）→ `npm run data`。tests/molecules.test.ts が式・角度・組み立て可否を照合する。
- アプリ全体の `.shell` クラスと名前がかぶらないこと（以前、ボーア模型の `.shell` の点線が全SVGに継承された）。
- デザイン: 実験台の色の背景＋分子模型キットの意匠。フォントは Dela Gothic One（見出し・大きな元素記号）/ BIZ UDPGothic（本文）/ Lexend（記号・数字）。
- `Ruby` コンポーネントは必ず1つの span で包む（flex/grid の親で文字がばらけるため）。
- ふりがな付きのボタンやリンクは、アクセシブルな名前に読みが混ざる（「水みずを…」）。Playwright では名前でなく href やクラスで探す。
- クエストは道しるべでロックしない。新しい目標の種類を足すときは、画面側で `markSeen()` を呼び、`goalMet()` と build-quests.mjs の検査に足す。

## 公開

- GitHub: `divingheadbutt-sketch/kagaku-no-daibouken`（公開リポジトリ）。main に push すると `.github/workflows/deploy.yml` がテスト→ビルド→GitHub Pages に公開する。
- URL: https://divingheadbutt-sketch.github.io/kagaku-no-daibouken/
- 公開リポジトリなので、このリポジトリのコミットのメールは GitHub の noreply アドレス（リポジトリ内 git config）。個人のメールアドレスに戻さないこと。
