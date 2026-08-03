# AGENTS.md

このファイルは、AI / コーディングエージェントがプロジェクトを理解するために最初に読む前指示書（規約の本文）です。
作業を始める前に必ず目を通してください。

> **このリポジトリでの扱い**
> 本ファイルが規約の「実体」です。`CLAUDE.md` / `GEMINI.md` / `.cursor/rules/` などはこのファイルを参照する
> だけのポインタなので、**内容を更新するときは原則この `AGENTS.md` だけを編集**してください。
> ChatGPT（ブラウザ版）など、リポジトリを自動で読まないツールを使う場合は、このファイルを手動で渡してください。

## 技術スタック

- **フレームワーク**: [Astro](https://astro.build/) v6（静的サイト生成 / SSG）
- **構成要素**: `.astro` テンプレート + バニラ JS（`src/scripts/`）+ SCSS（`src/styles/`）
- **主な外部ライブラリ**: `gsap` / `lenis` / `swiper` / `aos`（`package.json` 参照）

## 開発コマンド

```bash
npm ci             # 依存インストール（初回・CI）
npm run dev        # 開発サーバ（--host 付き）
npm run build      # 本番ビルド（dist/ 配下に出力）
npm run build:lowmem  # 低メモリ環境向けビルド（minify 抑制）
npm run preview    # ビルド成果物のプレビュー
```

ユーティリティ系は `package.json` の `scripts` を参照（画像クリーンアップ、UTF-8 変換、JSON 抽出など）。

## ディレクトリ構成

```
src/
  consts.js          プロジェクト固有定数を集約（ここを書き換えて使う）
  middleware.ts      dev 環境の URL 正規化（.html / index.html を吸収）
  layouts/
    Layout.astro     全ページ共通レイアウト。<head>・共通スクリプト読込はここ
  pages/             ルーティング（ファイル＝URL）
  components/        再利用 .astro コンポーネント
  scripts/           クライアント JS（ESM、default export 中心）
  styles/            SCSS / CSS
    global/          変数・mixin・関数（_index.scss が @forward の集約）
    program/         JS と連動する機能単位の SCSS（accordion, popup など）
    documents/       既存 HTML 資料用の素の CSS
astro.config.mjs     ビルド設定・エイリアス・カスタム統合・SCSS 設定
scripts/             Node 製のビルド/メンテ用スクリプト（src/scripts とは別物）
public/              そのまま配信される静的アセット
```

## 重要な規約

### 1. プロジェクト固有の値は `src/consts.js` に集約

公開ホスト・ベースディレクトリ（`BASE_DIR`）・画像パス・サイト名/説明・メタ情報・
グローバルナビ（`NAV_LIST`）などをここで一元管理する。
`BASE_DIR` を変えるとサイト全体の公開ルートが変わる。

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

### 3. ビルド出力形式

- `build.format: 'file'` → `src/pages/foo/index.astro` は `dist/.../foo.html` に出力。
- `astro.config.mjs` のカスタム統合で出力後にディレクトリ構成を調整：
  - `flattenDocuments` / `flattenPublications`: `xxx/index.html` → `xxx.html`
  - `moveIndexRoutesToDirectory`: 一部を `xxx.html` → `xxx/index.html` に戻す
- 出力先は `BASE_DIR` を含む `dist/` 配下（`outDir: './dist' + BASE_DIR`）。

### 4. クライアントスクリプトの読み込み

全ページ共通の JS は `src/layouts/Layout.astro` 末尾の `<script>` で一括 import・初期化している。
新しい共通スクリプトを追加するときはここに追記する。各スクリプトは `src/scripts/` に
1ファイル1機能・`export default` で置くのが慣例。

**初期化順序**: `initScroll()` はスクロール制御の土台なので必ず先頭で呼ぶ。他のスクリプトは
初期化済みであることを前提にしてよい（詳細は「重要な規約 5.」）。

### 5. スクロール制御は `src/scripts/scroll.js` 経由でのみ行う（重要）

慣性スクロール（Lenis）を使っているため、**素の `window.scrollTo` や `position: fixed` による
body 固定は Lenis の内部スクロール位置と同期が取れず不具合になる**。
スクロールに関わる操作は必ず `scroll.js` が公開する API だけを使うこと。

| API | 用途 |
|-----|------|
| `initScroll({ smooth })` | 初期化。**他のどのスクリプトより先に**呼ぶ（`Layout.astro` で実施済み） |
| `scrollToPos(pos, opts)` | 座標へスクロール |
| `scrollToEl(el, opts)` | 要素へスクロール（`offset` にヘッダー分を負値で渡す） |
| `lockScroll()` / `unlockScroll()` | モーダル等の背面スクロール停止・解除（入れ子可） |
| `markScrollable(root)` | 後から DOM に足した内側スクロール領域を登録 |

**禁止事項**

- `window.lenis` を作らない・参照しない。Lenis インスタンスは `scroll.js` の内部に閉じる。
- 「Lenis があれば A、なければ B」という分岐を呼び出し側に書かない。
  `scroll.js` の API は慣性スクロール無効時も同じ結果になるよう実装されている。
- body を `position: fixed` にして `window.scrollTo` で戻す固定方法は使わない（`lockScroll()` を使う）。
- `a[href*="#"]` に個別に click を登録しない。アンカーは `smoothScroll.js` が document への
  委譲で一括処理している（resize などでハンドラが多重登録される事故を防ぐため）。

**内側スクロール領域を作るときは `.js_scrollable` を付ける**

Lenis はホイール／タッチを奪うため、**目印がない要素は `overflow: auto` にしてもスクロールしない**。
モーダル内・横スクロール表・サイドバーなど「中身だけ動かしたい要素」には必ず `.js_scrollable` を付ける。
`initScroll()` 時に `data-lenis-prevent` が自動で付与され、`styles/program/scroll.scss` が
`overscroll-behavior: contain` を当てる。

ページ読み込み後に DOM へ追加した要素は自動付与の対象外なので、追加直後に
`markScrollable(追加した要素)` を呼ぶこと（`popup.js` が実例）。

**不具合の切り分け**

スクロール周りが怪しいときは、まず `src/consts.js` の `USE_SMOOTH_SCROLL` を `false` にする。
Lenis を使わずネイティブスクロールで全機能が動くので、Lenis 起因かどうかが一手で分かる。
`prefers-reduced-motion: reduce` の環境でも自動的に同じ経路になる。

### 6. 画像は必ず 2 倍（@2x / Retina）で書き出す

デザインツールなどから画像を書き出す・生成する際は、**表示サイズの 2 倍の解像度**で書き出すこと。
高精細（Retina）ディスプレイでの表示のぼやけを防ぐため、これは必須の規約とする。

- 例: 表示上 `400 × 300px` で配置する画像は、実データを `800 × 600px` で書き出す。
- HTML/CSS 側では表示サイズ（等倍のピクセル値）で指定し、画像データだけを 2 倍にする。

---

## SCSS の書き方（重要）

このプロジェクトの CSS 設計は **BEM をベースにした独自の命名規則** で統一されている。
**新規のスタイルも必ず既存の流儀に合わせる**こと。

### 命名規則（BEM 派生）

- **Block（ブロック）**: 小文字。複数語は **ケバブケース**（ハイフン）でつなぐ。
  - 例: `.about` / `.phase-free` / `.go-top`
- **Element（要素）**: ブロック名に **アンダースコア 1 つ（`_`）** を付けて連結する。
  - 例: `.about_title` / `.about_video` / `.phase-free_header`
  - **アンダースコアは「`__`（2 つ）」ではなく必ず「`_`（1 つ）」**。
- **入れ子の要素もアンダースコア 1 つでフラットに連結する**（クラス名で階層を表現）。
  - 例: `.phase-free_action` → その中の要素は `.phase-free_action_inner` / `.phase-free_action_main` / `.phase-free_action_sub`
  - クラス名自体が `block_parent_child` のように入れ子構造を表すネーミングになる。
- **Modifier（バリエーション）**: **ハイフン 2 つ（`--`）** で表す。
  - 例: `.phase-free_action--communicate` / `.phase-free_action--prepare`
- **State（状態）**: `is_` 接頭辞。JS でトグルする状態を表し、`&.is_xxx` で当てる。
  - 例: `.is_active` / `.is_scroll` / `.is_fixed` / `.is_small`
- **JS フック**: `js_` 接頭辞。**JS が参照する目印**で、原則スタイルの当て先と兼ねる場合もあるが、
  JS 側のセレクタとして安定させる役割。例: `.js_popup` / `.js_popup_close` / `.js_popup_body`
- **ヘルパー / ユーティリティ**: `hp_` 接頭辞（`src/styles/helper.scss` で自動生成、`!important` 付き）。
  - 例: `.hp_md_none`（md 以上で非表示）/ `.hp_mt_20` / `.hp_color_key` / `.hp_ta_center`
  - 値は `consts` 由来のマップ（色・ブレイクポイント）や数値ループから生成されるので、
    **新しい汎用ユーティリティが欲しいときは helper.scss にルールを足す**。

### アンパサンド（`&`）の使い方 — 連結は 1 階層まで

`&` でのセレクタ連結は **ブロックから 1 階層だけ**にとどめる設計。深いネストを作らない。

```scss
// ✅ 良い例（popup.scss の実パターン）：ブロック直下で & を 1 階層だけ展開
.js_popup {
    &_body {            // → .js_popup_body
        &.is_active { } // 状態は & で重ねてよい（これは「連結階層」ではない）
    }
    &_overlay { }       // → .js_popup_overlay
    &_close { }         // → .js_popup_close
    &_display {
        &:not(.is_scroll) { }   // 擬似クラス・状態はOK
        &.is_scroll { }
    }
}
```

```scss
// ❌ 避ける例：& 連結を 2 階層以上ネストしてクラス名を組み立てる
.js_popup {
    &_display {
        &_inner { }     // → .js_popup_display_inner を & の多重ネストで作らない
    }
}
```

- 孫要素を作りたいときは **入れ子で `&` を重ねず**、ブロック直下に `&_display_inner` のように
  1 階層で書くか、対象ブロックを起点に新しいルールとして書く。
- `&` を使ってよいのは次のケース:
  - ブロック → 要素の **1 階層の連結**（`&_xxx`）
  - **状態クラス**（`&.is_active`）、**擬似クラス/要素**（`&:hover` / `&::before`）、文脈条件（`&:not()`）
- 目的は「セレクタの詳細度を浅く保つ」「クラス名で全文検索しやすくする」こと。

### 値はハードコードせずグローバルのマップ／関数を使う

色・z-index・幅・ブレイクポイントなどは `src/styles/global/` のマップに集約済み。
`g` 名前空間（後述の自動注入）経由で参照する。

```scss
color: g.color('key');                       // 色は $color マップから
z-index: map.get(g.$z_index, 'popup');       // 重ね順は $z_index マップから
max-width: g.$inner_max;                      // インナー幅（$inner_max / $inner_max_small / $inner_min）
padding-top: map.get(g.$header_h, 'sm');      // ヘッダー高さ
font-family: g.font('base');                  // フォント
```

主な関数 / mixin（`src/styles/global/_function.scss`, `_mixin.scss`）:

- `g.color('key')` … 色を取得（多次元キーにも対応）
- `g.font('base')` … フォント取得
- `g.get_vw($px, $viewport)` … px を vw に変換（流動サイズ用）
- `g.mq('md')` … メディアクエリ（`@include g.mq('md') { ... }`）
- `g.close_icon()` / `g.arrow()` / `g.triangle()` … アイコン系
- `g.anchor_link()` … アンカー余白（ヘッダー高さ考慮）
- `g.tit` / `g.subtit` … 見出しサイズ
- `g.get_inner_side()` … インナーの片側余白

### サイズ・単位の設計

- `html { font-size: 10px }` 前提なので **`1rem = 10px`**。サイズは基本 **rem** で書く（`1.6rem = 16px`）。
- 流動的に縮ませたい値は `g.get_vw()` を使い、上限を `min()` で抑えるのが定石。
  - 例: `font-size: min(g.get_vw(14), 1.6rem);`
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

min 系（`md`/`lg`/`xl`）と max 系（`sm`/`lg_max`/`xl_max`）が両方あるので用途で使い分ける。

### スタイルの置き場所

- **コンポーネント固有**: 該当 `.astro` の `<style lang="scss">` に書く（スコープされる）。
- **JS と連動する機能単位**: `src/styles/program/*.scss`（accordion / popup など）。
  ファイル先頭で `@use "/src/styles/global/index" as g;` を宣言する既存の書き方に倣う。
- **グローバル基盤**: `src/styles/global/`。変数・mixin・関数を置き、`_index.scss` が `@forward` で集約。
  `_variables.scss` は**ビルド時に自動生成**されるので手で編集しない。
- **既存資料の素 CSS**: `src/styles/documents/`（BEM 規約の対象外。既存物の移植用）。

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
