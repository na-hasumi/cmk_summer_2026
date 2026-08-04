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

## 公開する（Vercel）

Git 連携はしていない。**ローカルから CLI で直接アップロードする**運用なので、
push しても自動デプロイはされない。公開したいときに下のコマンドを叩く。

Volta が `npm i -g vercel` の shim 作成に失敗するため、グローバルインストールはせず
`npx` 経由で使う。

```bash
npx vercel login   # 初回のみ。Continue with Email を選ぶ
npx vercel         # プレビューデプロイ（URL が発行されるだけで本番には反映されない）
npx vercel --prod  # 本番デプロイ（これが公開）
```

初回は対話でプロジェクト設定を聞かれる。`Link to existing project?` は `n`、
ディレクトリは `./`、`Want to modify these settings?` は `n`（Astro が自動判定され、
Build `npm run build` / Output `dist` になる）。

ソースを上げずにビルド済みの成果物だけ送りたい場合：

```bash
npx vercel build --prod
npx vercel deploy --prebuilt --prod
```

**公開URLが決まったら `src/consts.js` の `BASE_HOST` をそのURLに書き換えて、もう一度
`npx vercel --prod` を実行する**こと。canonical と OGP の絶対URLがこの値から組まれるため、
`https://example.com` のままだと OGP が表示されない。`BASE_DIR` はドメイン直下公開なので `'/'` のまま。

規約・構成は `AGENTS.md` を参照。
