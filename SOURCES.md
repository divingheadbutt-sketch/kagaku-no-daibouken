# データの出典

アプリの中の数値と名前は、以下の出典から取り込んでいる。数値は手で打たず、`data-src/` に保存した元データから `scripts/` のスクリプトで作る。

## 元素（`src/data/elements.json`）

| 項目 | 出典 | 元データ |
|---|---|---|
| 原子番号・元素記号・英語名・原子量・電子配置・電気陰性度・常温での状態・融点・沸点・発見年・CPK色・分類 | PubChem Periodic Table (NCBI), <https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON>（2026-12-20取得） | `data-src/pubchem-periodictable.json` |
| 日本語の元素名と読み | 日本化学会 命名法専門委員会の元素名表記（113〜118はIUPAC 2016年確定名の日本語表記） | `data-src/ja-names.json` |
| 族・周期・電子殻ごとの電子数 | 上記の原子番号と電子配置から計算（`scripts/build-elements.mjs`）。電子殻の数は電子配置の主量子数ごとの合計 | — |

分類（アルカリ金属・半金属など）は PubChem の GroupBlock をそのまま使う。ポロニウムを「半金属」とするなど、教科書と分け方が違う元素がある。

## 説明文（二層説明）

`data-src/element-texts.json`、`data-src/molecule-texts.json`。Claude Code が書いた文章で、`status: draft` は村田さんの確認待ち。確認がすむと `reviewed` にする。

## これから追加する出典（ステップ5）

- 分子の3D座標・性質: PubChem Compound
- 結合角: NIST Computational Chemistry Comparison and Benchmark Database (CCCBDB)
