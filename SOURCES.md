# データの出典

アプリの中の数値と名前は、以下の出典から取り込んでいる。数値は手で打たず、`data-src/` に保存した元データから `scripts/` のスクリプトで作る。

## 元素（`src/data/elements.json`）

| 項目 | 出典 | 元データ |
|---|---|---|
| 原子番号・元素記号・英語名・原子量・電子配置・電気陰性度・常温での状態・融点・沸点・発見年・CPK色・分類 | PubChem Periodic Table (NCBI), <https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON>（2026-12-20取得） | `data-src/pubchem-periodictable.json` |
| 日本語の元素名と読み | 日本化学会 命名法専門委員会の元素名表記（113〜118はIUPAC 2016年確定名の日本語表記） | `data-src/ja-names.json` |
| 中性子の数（1〜20番、原子のしくみ画面） | IUPAC 同位体存在度・原子量委員会（CIAAW）の同位体組成。天然でいちばん多い同位体の質量数 | `data-src/isotopes.json` |
| 族・周期・電子殻ごとの電子数 | 上記の原子番号と電子配置から計算（`scripts/build-elements.mjs`）。電子殻の数は電子配置の主量子数ごとの合計 | — |

分類（アルカリ金属・半金属など）は PubChem の GroupBlock をそのまま使う。ポロニウムを「半金属」とするなど、教科書と分け方が違う元素がある。

アプリの中の「出典と記録」画面（`#/about`、`src/data/sources.ts`）にも同じ内容を載せている。

## 説明文（二層説明）

`data-src/element-texts.json`、`data-src/molecule-texts.json`、`data-src/quests.json`（クエストのヒントと「わかったこと」）。Claude Code が書いた文章で、`status: draft` は村田さんの確認待ち。確認がすむと `reviewed` にする。

## 分子（`src/data/molecules.json`）

| 項目 | 出典 | 元データ |
|---|---|---|
| 原子・結合・3D座標・形式電荷 | PubChem Compound（各分子の CID、`data-src/molecule-list.json` に記載）の SDF。3D がない分子（H₂・F₂・NO₂）は 2D の SDF を使い、図鑑の3D表示は形のルールで並べ直す | `data-src/pubchem-sdf/*.sdf`（`scripts/fetch-molecules.mjs` で取得、2026-12-20） |
| 結合角 | 実験で測った代表値（教科書・NIST CCCBDB の実験値）を `molecule-list.json` に記載。PubChem の3D座標から測った値と 3° 以内で一致することをテストで確かめる（O₃・SO₂ は PubChem の座標が計算値のため 7° まで） | `data-src/molecule-list.json` |
| 組み立てられない理由（CO・O₃ など） | 配位結合・形式電荷・手の数を超える結合・電子が1個あまる分子を、上の SDF の電荷と結合から判定してテストで確かめる | — |

PubChem: <https://pubchem.ncbi.nlm.nih.gov/> ／ NIST CCCBDB: <https://cccbdb.nist.gov/>

ラボで作った図鑑にない分子の3D形は、PubChem の座標ではなく電子対反発の考え方（VSEPR）で並べた目安（`src/lib/chem/embed.ts`）。画面にも「おおよその目安」と出す。
