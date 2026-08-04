# cmk_summer_2026

コミックマーケット用のお品書きサイト（1ページのみ）。
画面中央のスライダーで頒布物の画像を切り替えて見せる。

## 開発を始める

```bash
npm ci
npm run dev     # 開発サーバ
npm run build   # 本番ビルド（dist/ に出力）
npm run preview # ビルド成果物のプレビュー
```

## まず書き換えるところ

- `src/consts.js`
  - `BASE_HOST` / `BASE_DIR` … 公開先。サブディレクトリ公開なら `BASE_DIR` を `'/xxx/'` に
  - `EVENT` … イベント名・日付・スペース・サークル名（タイトルと description に使われる）
  - `ITEMS` … スライダーに出す画像の一覧（縦横比は全部揃える）
  - `SLIDER_EFFECT` … 切り替えの演出（`'flip'` / `'cards'` / `'cube'`）
  - `SLIDER_LIFT` / `SLIDER_SPARKLE` / `SLIDER_HALO` … 浮き上がって落ちる動き／着地のキラキラ／後光の ON/OFF
  - `SHOW_TAPE` / `TAPE_TEXT` … ページ上下の KEEP OUT テープの ON/OFF と流す文字
- `public/images/items/` … お品書き画像（現状はダミーの単色画像）
- `public/images/common/ogp.png` … OGP 画像（1200×630 / 現状はダミー）
- `public/favicon.svg` / `public/apple-touch-icon.png` … アイコン（現状はダミー）

規約・構成は `AGENTS.md` を参照。
