# AGENTS.md

このファイルは、AI / コーディングエージェントがプロジェクトを理解するために最初に読む前指示書（規約の本文）です。
作業を始める前に必ず目を通してください。

> **このリポジトリでの扱い**
> 本ファイルが規約の「実体」です。`CLAUDE.md` / `GEMINI.md` / `.cursor/rules/` などはこのファイルを参照する
> だけのポインタなので、**内容を更新するときは原則この `AGENTS.md` だけを編集**してください。
> ChatGPT（ブラウザ版）など、リポジトリを自動で読まないツールを使う場合は、このファイルを手動で渡してください。

## このサイトについて

コミックマーケット用の **お品書きサイト**。ページは `/`（トップ）の **1ページのみ**。

- ヘッダー・フッター・グローバルナビは **存在しない**
- 画面中央に「画像が切り替わるスライダー」があるだけの構成
- 背景やパーツにアニメーションを効かせて見せるサイトなので、**演出まわりのコードが主役**になる

ページを増やす予定はない。何かを足すときは、まず「1ページに収まらないか」を検討する。

## 技術スタック

- **フレームワーク**: [Astro](https://astro.build/) v6（静的サイト生成 / SSG）
- **構成要素**: `.astro` テンプレート + バニラ JS（`src/scripts/`）+ SCSS（`src/styles/`）
- **主な外部ライブラリ**: `swiper`（スライダー）/ `gsap`（登場アニメーション）/ `lenis`（慣性スクロール）

## 開発コマンド

```bash
npm ci             # 依存インストール（初回・CI）
npm run dev        # 開発サーバ（--host 付き）
npm run build      # 本番ビルド（dist/ 配下に出力）
npm run preview    # ビルド成果物のプレビュー
```

## ディレクトリ構成

```
src/
  consts.js          プロジェクト固有の値を集約（公開先・イベント情報・お品書き画像）
  layouts/
    Layout.astro     共通レイアウト。<head>・背景・共通スクリプト読込はここ
  pages/
    index.astro      唯一のページ
  components/
    BgAnimation.astro  画面全体に敷く背景アニメーション（奥の背景＋手前の霧の2層）
    BgStripe.astro     背景の斜めストライプ（帯ごとに文字が上下スクロール）
    ItemSlider.astro   お品書きスライダー（枠の寸法・矢印・ページ送り・演出）
    ItemFrame.astro    スライダーの枠（ケース）。中身は <slot />
    EventCard.astro    開催情報のパネルと値札プレート
    Tape.astro         ページ上下の KEEP OUT テープ（文字が流れる帯）
  scripts/           クライアント JS（ESM、default export 中心）
  styles/            SCSS
    global/          変数・mixin・関数・共通キーフレーム（_index.scss が @forward の集約）
    program/         JS と連動する機能単位の SCSS
astro.config.mjs     ビルド設定・エイリアス・SCSS 設定
public/              そのまま配信される静的アセット（お品書き画像・OGP・favicon）
```

## 重要な規約

### 1. プロジェクト固有の値は `src/consts.js` に集約

公開ホスト・ベースディレクトリ（`BASE_DIR`）・画像パス・イベント情報（`EVENT`）・
メタ情報・**頒布物の情報（`BOOK`）**・**スライダーに出す画像（`ITEMS`）** をここで一元管理する。

- 中身の差し替え（イラストの追加・削除、判型やタグの変更）は `ITEMS` / `BOOK` の編集だけで
  済むようにしておくこと。コンポーネント側に画像パスや本の情報を直書きしない。
- **枠（ケース）は全スライド共通で固定**。頒布物は1冊で、スライダーで切り替わるのは
  その中に入るイラストだけ、という構成。だから本の情報（タイトル・タグ・NEW バッジ）は
  スライドごとではなく `BOOK` に1つだけ持つ。
- `BASE_DIR` を変えるとサイト全体の公開ルートが変わる（サブディレクトリ公開時は `'/xxx/'`）。
- `SLIDER_EFFECT` でスライダーの切り替え演出を変える（`'flip'` / `'fade'` / `'cards'` / `'cube'`）。
  4種類とも `ItemSlider.astro` が読み込んでおり、値を書き換えるだけで切り替わる。
  枠の窓は `overflow: hidden` なので、外へ大きくはみ出す `cards` / `cube` は端が切れる。
- `SLIDER_LIFT` / `SLIDER_HALO` で、「手前に浮き上がってストンと落ちる」動きと
  背後の後光の ON/OFF をそれぞれ切り替える。
  **後光は `true` でも PC でしか出ない**（`$breakpoints` の `'pc'` と `isPc()` で切っている）。
  スマホ・タブレットでは、円錐グラデ＋マスクの描き直しが重すぎて、
  演出どころかめくり自体をカクつかせるため。浮き沈み（`SLIDER_LIFT`）は全環境で出す。
  Swiper のエフェクトは進捗 0→1 の補間なので山なりの動きが作れない。そのため
  **めくり（Swiper：窓の中のイラスト）と 浮き沈み（GSAP：枠 `.js_item-slider_frame`）を分担**させている。
  枠にしか触らないので Swiper の transform とはぶつからない。この分担は崩さないこと。
- `CAPTURE_MODE` を `true` にすると、サムネ・スクショ撮影用に矢印とページ送りを出さず、
  自動スライドも止める。切り替えはキーボードの左右キーかドラッグで行う。撮影後は `false` に戻す。

### 2. パスエイリアス（import 時は必ずこれを使う）

`astro.config.mjs` の `vite.resolve.alias` で定義：

| エイリアス | 実体 |
|------------|------|
| `@components` | `/src/components` |
| `@layouts` | `/src/layouts` |
| `@styles` | `/src/styles` |
| `@scripts` | `/src/scripts` |
| `@pages` | `/src/pages` |

- 定数は `import { ... } from '/src/consts'`（絶対パス）または相対パスで読む。
- **存在しないエイリアスを使うとビルドが解決エラーになる**ので注意。

### 3. ビルド出力

`dist` + `BASE_DIR` 配下に出力される（`outDir: './dist' + BASE_DIR`）。
1ページなので特別な後処理はしていない。`dist/index.html` と `_astro/`・`images/` がそのまま公開物。

### 4. クライアントスクリプトの読み込み

全ページ共通の JS は `src/layouts/Layout.astro` 末尾の `<script>` で import・初期化している。
機能単位のスクリプトは、その機能を持つコンポーネントの `<script>` に書く（例: `ItemSlider.astro` の Swiper 初期化）。
`src/scripts/` には 1ファイル1機能・`export default` で置くのが慣例。

**初期化順序**: `initScroll()` はスクロール制御の土台なので必ず先頭で呼ぶ。

### 5. スクロール制御は `src/scripts/scroll.js` 経由でのみ行う（重要）

慣性スクロール（Lenis）を使っているため、**素の `window.scrollTo` や `position: fixed` による
body 固定は Lenis の内部スクロール位置と同期が取れず不具合になる**。
スクロールに関わる操作は必ず `scroll.js` が公開する API だけを使うこと。

| API | 用途 |
|-----|------|
| `initScroll({ smooth })` | 初期化。**他のどのスクリプトより先に**呼ぶ（`Layout.astro` で実施済み） |
| `scrollToPos(pos, opts)` | 座標へスクロール |
| `scrollToEl(el, opts)` | 要素へスクロール |
| `lockScroll()` / `unlockScroll()` | モーダル等の背面スクロール停止・解除（入れ子可） |
| `markScrollable(root)` | 後から DOM に足した内側スクロール領域を登録 |

**禁止事項**

- `window.lenis` を作らない・参照しない。Lenis インスタンスは `scroll.js` の内部に閉じる。
- 「Lenis があれば A、なければ B」という分岐を呼び出し側に書かない。
  `scroll.js` の API は慣性スクロール無効時も同じ結果になるよう実装されている。
- body を `position: fixed` にして `window.scrollTo` で戻す固定方法は使わない（`lockScroll()` を使う）。

**内側スクロール領域を作るときは `.js_scrollable` を付ける**

Lenis はホイール／タッチを奪うため、**目印がない要素は `overflow: auto` にしてもスクロールしない**。
モーダル内・横スクロール表など「中身だけ動かしたい要素」には必ず `.js_scrollable` を付ける。
`initScroll()` 時に `data-lenis-prevent` が自動で付与され、`styles/program/scroll.scss` が
`overscroll-behavior: contain` を当てる。
ページ読み込み後に DOM へ追加した要素は自動付与の対象外なので、追加直後に `markScrollable(追加した要素)` を呼ぶ。

**不具合の切り分け**

スクロール周りが怪しいときは、まず `src/consts.js` の `USE_SMOOTH_SCROLL` を `false` にする。
Lenis を使わずネイティブスクロールで全機能が動くので、Lenis 起因かどうかが一手で分かる。
`prefers-reduced-motion: reduce` の環境でも自動的に同じ経路になる。

### 6. アニメーションの方針

演出が主役のサイトなので、書き方を揃えておく。

- **ループし続ける装飾**（背景の漂い・明滅など）は **CSS アニメーション**で書く。
  使い回すキーフレームは `src/styles/global/_animation.scss`、そのブロックでしか使わないものは
  ブロックの SCSS 内に置く。
- **登場・インタラクションの演出**は **GSAP** を使う。
  `gsap.from()`（現在の状態へ向かって動かす）で書き、**JS が動かなくても中身が見える**状態を保つ。
  CSS で `opacity: 0` にして JS で戻す書き方はしない。
- **`prefers-reduced-motion: reduce` では必ず動きを止める**。
  - CSS: `@include g.reduce_motion { animation: none; }`
  - JS: `window.matchMedia('(prefers-reduced-motion: reduce)').matches` で分岐（Swiper の autoplay も止める）
- スクロール連動を足すなら GSAP ScrollTrigger を使う。Lenis との同期は `scroll.js` が済ませているので、
  呼び出し側で `ScrollTrigger.update()` を呼ぶ必要はない。

### 7. 画像は必ず 2 倍（@2x / Retina）で書き出す

デザインツールなどから画像を書き出す・生成する際は、**表示サイズの 2 倍の解像度**で書き出すこと。
高精細（Retina）ディスプレイでの表示のぼやけを防ぐため、これは必須の規約とする。

- 例: 表示上 `400 × 300px` で配置する画像は、実データを `800 × 600px` で書き出す。
- HTML/CSS 側では表示サイズ（等倍のピクセル値）で指定し、画像データだけを 2 倍にする。
- `ITEMS` の `width` / `height` には **画像データの実サイズ**（2倍側）を入れる。
- **お品書き画像は全部同じ縦横比で用意する**。スライダーの 3D エフェクトはスライドを重ねて
  絶対配置するため枠の大きさが中身から決まらず、`ItemSlider.astro` が `ITEMS[0]` の縦横比を
  `--slider-ratio` として CSS に渡して枠を確定させている（比率が違う画像は `object-fit: cover`
  で切れる）。枠の寸法は「窓の幅（`--visual-w`）を先に決めて、高さを縦横比から掛け算で出す」
  順で組んであるので、画面が狭くて幅が詰まっても窓の比率は崩れない。

---

## SCSS の書き方（重要）

このプロジェクトの CSS 設計は **BEM をベースにした独自の命名規則** で統一されている。
**新規のスタイルも必ず既存の流儀に合わせる**こと。

### 命名規則（BEM 派生）

- **Block（ブロック）**: 小文字。複数語は **ケバブケース**（ハイフン）でつなぐ。
  - 例: `.top` / `.item-slider` / `.bg-anim`
- **Element（要素）**: ブロック名に **アンダースコア 1 つ（`_`）** を付けて連結する。
  - 例: `.item-slider_img` / `.bg-anim_blob`
  - **アンダースコアは「`__`（2 つ）」ではなく必ず「`_`（1 つ）」**。
- **入れ子の要素もアンダースコア 1 つでフラットに連結する**（クラス名で階層を表現）。
  - 例: `.item-slider_body` → その中の要素は `.item-slider_body_inner`
- **Modifier（バリエーション）**: **ハイフン 2 つ（`--`）** で表す。
  - 例: `.item-slider_arrow--prev` / `.bg-anim_blob--01`
- **State（状態）**: `is_` 接頭辞。JS でトグルする状態を表し、`&.is_xxx` で当てる。
  - 例: `.is_active` / `.is_fixed`
- **JS フック**: `js_` 接頭辞。**JS が参照する目印**で、JS 側のセレクタとして安定させる役割。
  例: `.js_item-slider` / `.js_scrollable`
- **ヘルパー / ユーティリティ**: `hp_` 接頭辞（`src/styles/helper.scss` で自動生成、`!important` 付き）。
  - 例: `.hp_md_none`（md 以上で非表示）/ `.hp_mt_20` / `.hp_color_key` / `.hp_ta_center`
  - 値は `_config.scss` のマップ（色・ブレイクポイント）や数値ループから生成されるので、
    **新しい汎用ユーティリティが欲しいときは helper.scss にルールを足す**。

### アンパサンド（`&`）の使い方 — 連結は 1 階層まで

`&` でのセレクタ連結は **ブロックから 1 階層だけ**にとどめる設計。深いネストを作らない。

```scss
// ✅ 良い例：ブロック直下で & を 1 階層だけ展開
.item-slider {
    &_arrow {                  // → .item-slider_arrow
        &--prev { }            // モディファイアは & で重ねてよい
        &:hover { }            // 擬似クラス・状態も OK
    }
    &_pagination { }           // → .item-slider_pagination
}
```

```scss
// ❌ 避ける例：& 連結を 2 階層以上ネストしてクラス名を組み立てる
.item-slider {
    &_body {
        &_inner { }     // → .item-slider_body_inner を & の多重ネストで作らない
    }
}
```

- 孫要素を作りたいときは **入れ子で `&` を重ねず**、ブロック直下に `&_body_inner` のように
  1 階層で書くか、対象ブロックを起点に新しいルールとして書く。
- `&` を使ってよいのは次のケース:
  - ブロック → 要素の **1 階層の連結**（`&_xxx`）
  - **モディファイア**（`&--xxx`）、**状態クラス**（`&.is_active`）、**擬似クラス/要素**（`&:hover` / `&::before`）
- 目的は「セレクタの詳細度を浅く保つ」「クラス名で全文検索しやすくする」こと。

### 値はハードコードせずグローバルのマップ／関数を使う

色・z-index・幅・ブレイクポイントなどは `src/styles/global/` のマップに集約済み。
`g` 名前空間（後述の自動注入）経由で参照する。

```scss
color: g.color('key');                       // 色は $color マップから
z-index: map.get(g.$z_index, 'ui');          // 重ね順は $z_index マップから
max-width: g.$inner_max;                     // インナー幅（$inner_max / $inner_max_small / $inner_min）
font-family: g.font('base');                 // フォント
```

主な関数 / mixin（`src/styles/global/_function.scss`, `_mixin.scss`）:

- `g.color('key')` … 色を取得（多次元キーにも対応）
- `g.font('base')` / `g.font('en')` / `g.font('en_cond')` / `g.font('display')` … フォント取得
  （`display` は Dela Gothic One。1ウェイトのみなので `font-weight` では太らせない。
  `en_cond` は Barlow Condensed。値札の数字や型番など、幅を詰めたい英数字に使う）
- `g.metal_texture($opacity, $scale)` … 金属の質感（ざらつき・ヘアライン・擦れ傷）を重ねる層。
  画像は使わず SVG のノイズで作る。重ねる用の擬似要素に当てて使う
  （ex: `&::after { content: ''; @include g.metal_texture(); }`）
- `g.get_vw($px, $viewport)` … px を vw に変換（流動サイズ用）
- `g.mq('md')` … メディアクエリ（`@include g.mq('md') { ... }`）
- `g.reduce_motion` … `prefers-reduced-motion: reduce` 用（`@include g.reduce_motion { ... }`）
- `g.close_icon()` / `g.arrow()` / `g.triangle()` … アイコン系
- `g.tit` / `g.subtit` … 見出しサイズ
- `g.get_inner_side()` … インナーの片側余白

### サイズ・単位の設計

- `html { font-size: 10px }` 前提なので **`1rem = 10px`**。サイズは基本 **rem** で書く（`1.6rem = 16px`）。
- 流動的に縮ませたい値は `g.get_vw()` を使い、上限を `min()` で抑えるのが定石。
  - 例: `font-size: min(g.get_vw(14), 1.6rem);`
- 画面の高さいっぱいに置くものは `vh` ではなく **`dvh`**（モバイルのアドレスバーで破綻しないため）。
- mixin 内のローカル変数は `$_` 接頭辞を付ける（例: `$_size: 30px;`）。

### ブレイクポイント

`src/styles/global/_config.scss` の `$breakpoints` に定義。`g.mq('xx')` で使う。

| キー | 条件 |
|------|------|
| `xs` | `max-width: 375px` |
| `sm` | `max-width: 767px` |
| `md` | `min-width: 768px` |
| `lg` | `min-width: 992px` |
| `lg_max` | `max-width: 991px` |
| `xl` | `min-width: 1260px` |
| `xl_max` | `max-width: 1259px` |
| `side` | `min-width: 992px` かつ `orientation: landscape` |
| `pc` | `min-width: 992px` かつ `hover: hover` かつ `pointer: fine` |

min 系（`md`/`lg`/`xl`）と max 系（`sm`/`lg_max`/`xl_max`）が両方あるので用途で使い分ける。

`side` は「スライダーの脇にイベントカードを置けるか」を判定する専用のキー。
縦向きのタブレットは幅が 992px を超えても縦に積みたい（そのほうがスライダーを大きく取れる）ので、
幅だけでなく画面の向きまで見ている。**横並びにできるかどうかの分岐はこのキーを使う**こと。

`pc` は「重い演出（後光）を出してよい環境か」を判定する専用のキー。
描画の重さを決めるのは論理ピクセル幅ではなく **実画素数 × リフレッシュレート**なので、
幅だけでは足りない（高精細・高リフレッシュのスマホほど 1 フレームの予算が厳しい）。
そこでマウスの有無＝タッチ端末でないかまで見ている。iPad はトラックパッドを繋いでも
`pointer: coarse` を返すので、このキーからは外れる。
**「スマホ・タブレットでは出さない」という分岐はこのキーを使う**こと。
JS 側から同じ判定をするときは `ItemSlider.astro` の `isPc()` に倣い、**条件文字列をこの表と揃える**。

### スタイルの置き場所

- **コンポーネント固有**: 該当 `.astro` の `<style lang="scss">` に書く（スコープされる）。
- **JS と連動する機能単位**: `src/styles/program/*.scss`（現状は `scroll.scss` のみ）。
  ファイル先頭で `@use "/src/styles/global/index" as g;` を宣言する既存の書き方に倣う。
- **グローバル基盤**: `src/styles/global/`。変数・mixin・関数・共通キーフレームを置き、
  `_index.scss` が `@forward` で集約。
  `_variables.scss` は**ビルド時に自動生成**されるので手で編集しない。

### グローバル定義の自動注入

`astro.config.mjs` の `css.preprocessorOptions.scss.additionalData` により、
全 SCSS の先頭へ `@use "/src/styles/global/index" as g;`（と `sass:math` / `sass:map`）が
**自動で注入される**。そのため `.astro` のスコープ `<style lang="scss">` では、何も書かずに
`g.color(...)` や `g.mq(...)` をそのまま使える。

## 作業時の注意

- Windows 環境（パス区切り・PowerShell）。`npm run dev` は `--host` 付きで起動。
- 既存ファイルの体裁・命名（上記 BEM 規約、日本語コメント）に必ず合わせる。
- 外部ライブラリの import 名は `package.json` の正式名に合わせる
  （例: lenis は `'lenis'`。旧名 `'@studio-freight/lenis'` ではない）。
- `public/` にあるダミー画像（お品書き・OGP・favicon）は本番前に必ず差し替える。
