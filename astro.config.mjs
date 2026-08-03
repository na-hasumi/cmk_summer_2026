// @ts-check
import { BASE_HOST, BASE_DIR } from './src/consts.js';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { renameCommonCssIntegration } from './scripts/rename-common-css.mjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// path
const baseUrl = BASE_HOST + BASE_DIR;

// 低メモリビルド用フラグ（minify を抑制して esbuild のメモリ消費を下げる）
// cmd:  set LOW_MEM_BUILD=1 && npm run build
// pwsh: $env:LOW_MEM_BUILD="1"; npm run build
const LOW_MEM_BUILD = process.env.LOW_MEM_BUILD === '1';

/**
 * dev 時のみ、リポジトリ直下の指定フォルダを同名のルート絶対パスで配信する。
 * 本番では実サイト(meiji.com)側の実ファイルが /common/ や /meijimakeswellness/ を解決するため、
 * ここで配信する repo 直下フォルダは「dev 専用のプレースホルダ」（git では untracked 運用）。
 * @param {string[]} dirs 配信するリポジトリ直下フォルダ名（例: ['common', 'meijimakeswellness']）
 */
const serveRootDirsInDev = (dirs) => {
  /** @param {string} filePath */
  const getMimeType = (filePath) => {
    const types = {
      '.css': 'text/css; charset=utf-8',
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.json': 'application/json',
      '.svg': 'image/svg+xml',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
      '.ico': 'image/x-icon',
      '.woff': 'font/woff',
      '.woff2': 'font/woff2',
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.map': 'application/json',
    };
    return types[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
  };

  return {
    name: 'serve-root-dirs-in-dev',
    configureServer(/** @type {import('vite').ViteDevServer} */ server) {
      // 各フォルダの { ルート絶対パスの接頭辞, 実体ディレクトリ } を事前解決
      const roots = dirs.map((dir) => ({
        prefix: `/${dir}/`,
        root: path.resolve(`./${dir}`),
      }));

      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0] ?? '';
        const match = roots.find((r) => url.startsWith(r.prefix));
        if (!match) return next();

        const rel = decodeURIComponent(url.slice(match.prefix.length));
        const filePath = path.normalize(path.join(match.root, rel));
        if (!filePath.startsWith(match.root)) {
          res.statusCode = 403;
          res.end('Forbidden');
          return;
        }

        fs.readFile(filePath, (err, data) => {
          if (err) {
            next();
            return;
          }
          res.setHeader('Content-Type', getMimeType(filePath));
          res.end(data);
        });
      });
    },
  };
};

// SCSS変数ファイルを生成するプラグイン
const generateScssVariables = () => {
  return {
    name: 'generate-scss-variables',
    buildStart() {
      const variablesContent = `// 動的に生成される変数ファイル
      // このファイルはビルド時にastro.config.mjsの設定から生成されます
      $app-base-path: '${BASE_DIR}';`;
      const variablesPath = path.resolve('./src/styles/global/_variables.scss');
      fs.writeFileSync(variablesPath, variablesContent);
    }
  };
};

// documentsディレクトリ構造をフラット化するインテグレーション
// documents/xxx/index.html -> documents/xxx.html
const flattenDocuments = () => {
  return {
    name: 'flatten-documents',
    hooks: {
      'astro:build:done': async (/** @type {{ dir: URL }} */ { dir }) => {
        const distDir = fileURLToPath(dir);
        const documentsDir = path.join(distDir, 'documents');
        
        if (fs.existsSync(documentsDir)) {
          const items = fs.readdirSync(documentsDir, { withFileTypes: true });
          
          for (const item of items) {
            if (item.isDirectory()) {
              const dirPath = path.join(documentsDir, item.name);
              const indexHtmlPath = path.join(dirPath, 'index.html');
              
              if (fs.existsSync(indexHtmlPath)) {
                const newFilePath = path.join(documentsDir, `${item.name}.html`);
                fs.renameSync(indexHtmlPath, newFilePath);
                try {
                  fs.rmdirSync(dirPath);
                  console.log(`Flattened: ${item.name}/index.html -> ${item.name}.html`);
                } catch (e) {
                  // ディレクトリが空でない場合は警告だけ出して残す
                  console.warn(`Directory not empty, skipped removal: ${dirPath}`);
                }
              }
            }
          }
        }
      }
    }
  };
};

// publicationsディレクトリ構造をフラット化するインテグレーション
// publications/2023/index.html -> publications/2023.html
const flattenPublications = () => {
  return {
    name: 'flatten-publications',
    hooks: {
      'astro:build:done': async (/** @type {{ dir: URL }} */ { dir }) => {
        const distDir = fileURLToPath(dir);
        const publicationsDir = path.join(distDir, 'publications');

        if (fs.existsSync(publicationsDir)) {
          const items = fs.readdirSync(publicationsDir, { withFileTypes: true });

          for (const item of items) {
            if (item.isDirectory()) {
              const dirPath = path.join(publicationsDir, item.name);
              const indexHtmlPath = path.join(dirPath, 'index.html');

              if (fs.existsSync(indexHtmlPath)) {
                const newFilePath = path.join(publicationsDir, `${item.name}.html`);
                fs.renameSync(indexHtmlPath, newFilePath);
                try {
                  fs.rmdirSync(dirPath);
                  console.log(`Flattened: publications/${item.name}/index.html -> publications/${item.name}.html`);
                } catch (e) {
                  // ディレクトリが空でない場合は警告だけ出して残す
                  console.warn(`Directory not empty, skipped removal: ${dirPath}`);
                }
              }
            }
          }
        }
      }
    }
  };
};

// build.format='file' のとき、src/pages/**/index.astro に対応する出力を
// dist/xxx.html -> dist/xxx/index.html に移動する（例外的に index.html 形式が欲しいケース用）
const moveIndexRoutesToDirectory = () => {
  return {
    name: 'move-index-routes-to-directory',
    hooks: {
      'astro:build:done': async (/** @type {{ dir: URL }} */ { dir }) => {
        const distDir = fileURLToPath(dir);
        const pagesRoot = path.resolve('./src/pages');

        /** @param {string} current */
        const walkPages = (current) => {
          const entries = fs.readdirSync(current, { withFileTypes: true });
          for (const entry of entries) {
            const fullPath = path.join(current, entry.name);
            if (entry.isDirectory()) {
              walkPages(fullPath);
              continue;
            }
            if (!entry.isFile()) continue;
            if (entry.name !== 'index.astro') continue;

            const rel = path.relative(pagesRoot, fullPath);
            const relPosix = rel.split(path.sep).join('/');
            // "service/index.astro" -> "service"
            const routeDir = relPosix.replace(/\/index\.astro$/, '');
            if (!routeDir) continue; // root (src/pages/index.astro) はそのまま dist/index.html

            const from = path.join(distDir, `${routeDir}.html`);
            const toDir = path.join(distDir, routeDir);
            const to = path.join(toDir, 'index.html');

            if (fs.existsSync(from)) {
              fs.mkdirSync(toDir, { recursive: true });
              fs.renameSync(from, to);
              console.log(`Index route: ${routeDir}.html -> ${routeDir}/index.html`);
            }
          }
        };

        walkPages(pagesRoot);
      },
    },
  };
};

// _astro 配下に残るハッシュ付きファイル名を固定名に直す（差分納品向け）
// - rollupOptions.output で大半は [name] 固定にしているが、次の2種だけハッシュが残る:
//   1) コンポーネント由来 CSS（例 Layout.<hash>.css）… Layout.css と名前衝突するため Rollup が自動付与
//   2) ホイスト <script> バンドル（例 Layout.astro_astro_type_script_index_0_lang.<hash>.js）… Astro が焼き込む
// ハッシュ値に依存しない固定名へリネームし、HTML/CSS/JS 内の参照も同時に書き換える。
// → ソース未変更なら毎回同名・同内容で出力され、変更したファイルだけが差分に出る。
const fixAstroAssetNames = () => {
  // name.<8桁ハッシュ>.ext を検出（拡張子はドットを含まない）
  const HASH_RE = /^(.*)\.([A-Za-z0-9_-]{8})(\.[^.]+)$/;

  return {
    name: 'fix-astro-asset-names',
    hooks: {
      'astro:build:done': async (/** @type {{ dir: URL }} */ { dir }) => {
        const distDir = fileURLToPath(dir);
        const astroDir = path.join(distDir, '_astro');
        if (!fs.existsSync(astroDir)) return;

        const files = fs
          .readdirSync(astroDir, { withFileTypes: true })
          .filter((e) => e.isFile())
          .map((e) => e.name);

        // 既存名の集合（衝突判定用。処理しながら更新する）
        const taken = new Set(files);
        /** @type {Map<string,string>} old -> new */
        const renames = new Map();

        // 決定的にするため名前順で処理
        for (const file of [...files].sort()) {
          const m = file.match(HASH_RE);
          if (!m) continue;
          const [, base, , ext] = m;

          let target = `${base}${ext}`;
          if (target !== file && taken.has(target)) {
            // 非ハッシュ名と衝突（例: Layout.css が既にある）→ ハッシュ非依存の固定代替名
            target = `${base}.scoped${ext}`;
            let n = 2;
            while (taken.has(target)) { target = `${base}.scoped${n}${ext}`; n++; }
          }
          if (target === file) continue;

          renames.set(file, target);
          taken.delete(file);
          taken.add(target);
        }

        if (renames.size === 0) return;

        // 1) 実ファイルをリネーム
        for (const [oldName, newName] of renames) {
          fs.renameSync(path.join(astroDir, oldName), path.join(astroDir, newName));
          console.log(`Fixed asset name: ${oldName} -> ${newName}`);
        }

        // 2) 参照を書き換え（dist 配下の html/css/js 内の旧ファイル名 → 新ファイル名）
        const rewriteExts = new Set(['.html', '.css', '.js']);
        /** @param {string} d */
        const walk = (d) => {
          for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
            const full = path.join(d, ent.name);
            if (ent.isDirectory()) { walk(full); continue; }
            if (!rewriteExts.has(path.extname(ent.name).toLowerCase())) continue;

            let txt = fs.readFileSync(full, 'utf8');
            let changed = false;
            for (const [oldName, newName] of renames) {
              if (txt.includes(oldName)) {
                txt = txt.split(oldName).join(newName);
                changed = true;
              }
            }
            if (changed) fs.writeFileSync(full, txt);
          }
        };
        walk(distDir);
      },
    },
  };
};

// https://astro.build/config
export default defineConfig({
  site: baseUrl,
  outDir: './dist' + BASE_DIR,
  base: BASE_DIR,
  compressHTML: false,
  // *.astro -> *.html の「ファイル形式」で出力する（/xxx/index.html ではなく /xxx.html）
  // 例: src/pages/analysis/automobile.astro -> dist/analysis/automobile.html
  build: {
    format: 'file',
  },
  // 末尾スラッシュURLを避け、/xxx.html に寄せる（リンクは「気にしない」でOKとのことだが整合のため）
  trailingSlash: 'ignore',
  integrations: [
    sitemap(),
    flattenDocuments(),
    flattenPublications(),
    moveIndexRoutesToDirectory(),
    // 最後に実行：_astro のハッシュ名を固定名へ（HTML 等の位置が確定した後に参照を書き換える）
    fixAstroAssetNames(),
    // fixAstroAssetNames の後に実行：全ページ共通CSSに付くページ由来名（例 404error-2.css）を
    // common*.css に直す。判定ルールと理由は scripts/rename-common-css.mjs のコメント参照。
    renameCommonCssIntegration(),
  ],
  scopedStyleStrategy: 'class', //CSSスコープの方法
  devToolbar: {
    enabled: false// Astro Dev Toolbar（メニューバー）を非表示
  },
  vite: {
    plugins: [generateScssVariables()], //ex) serveRootDirsInDev(['common', 'meijimakeswellness'])
    resolve: {
      alias: {
        '@components': '/src/components',
        '@layouts': '/src/layouts',
        '@styles': '/src/styles',
        '@scripts': '/src/scripts',
        '@pages': '/src/pages',
      }
    },
    build: {
      rollupOptions: {
        output: {
          // ハッシュなし固定ファイル名で出力する（残るハッシュは fixAstroAssetNames で固定名化）
          entryFileNames: '_astro/[name].js',
          chunkFileNames: '_astro/chunks/[name].js',
          assetFileNames: '_astro/[name][extname]',
        }
      },
      // NOTE: 画質/機能を変えずに最も効くのが minify 無効化（生成物は大きくなる）
      // JS minify / CSS minify のどちらも esbuild 経由でメモリを食うことがある
      ...(LOW_MEM_BUILD
        ? {
            minify: false,
            cssMinify: false,
            sourcemap: false,
          }
        : {}),
    },
    css: {
      preprocessorOptions: {
        scss: {
          // Sass 側が確実に解決できる探索パス（@use "global" など）
          // ※ Vite の resolve.alias（@styles など）は Sass の @use/@forward では効かないことがある
          // Vite / Sass のバージョン差分で `includePaths` / `loadPaths` のどちらが使われるかが変わるため両方設定する
          includePaths: ['src/styles'],
          loadPaths: ['src/styles'],
          additionalData: `
            @use "sass:math";
            @use "sass:map";
            // Vite が確実に解決できる絶対パス形式にする（相対解決で /src/styles/program/... に寄るのを防ぐ）
            @use "/src/styles/global/index" as g;
          `
        }
      }
    }
  }
});
