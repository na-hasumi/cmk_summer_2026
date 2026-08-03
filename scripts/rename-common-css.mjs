#!/usr/bin/env node
/**
 * _astro 配下の「サイト全体で共通のCSS」に付いてしまう、実態と合わないページ由来名を
 * common.css / common-2.css … へリネームし、dist 内の参照も書き換えます。
 *
 * ■ なぜ 404error-2.css のような名前になるのか
 *   astro.config.mjs の rollupOptions で assetFileNames から [hash] を外しているため、
 *   Astro は CSS チャンク名を「そのCSSを読み込む最初のページ名」から作る方式に切り替わる
 *   （astro/dist/core/build/plugins/plugin-css.js の namingIncludesHash 分岐 → createSlugger）。
 *   ページは routeComparator でソートされ、第1セグメントの localeCompare により
 *   数字始まりの 404error が全ルートの先頭に来る。その結果 Header/Footer など
 *   全ページ共通のCSSが 404error-2.css という名前で出力される。
 *   （Astro 側の回避リスト confusingBaseNames は "404" / "500" の完全一致のみで、
 *     404error.astro には効かない。末尾の -2 は同名キーの衝突連番）
 *
 * ■ リネーム対象の判定（3つすべてを満たすもの）
 *   1. 名前が src/pages のページ名由来（Astro の slugger と同じ規則で算出した名前と一致）
 *   2. 参照元HTMLが特定ディレクトリ配下に収まらず、サイト全体に散っている
 *   3. 全ページの SITE_WIDE_RATIO 以上から参照されている
 *   → documents-_id_.css のように documents/ 配下だけで使われるものは 2 で除外される
 *     （名前が実態と合っているため触らない）。
 *   → Layout.css / Carousel.css のようなコンポーネント由来名は 1 で除外される。
 *
 * ■ 単体実行（dist を書き換えずに判定結果だけ見る）
 *   node scripts/rename-common-css.mjs            # dry-run
 *   node scripts/rename-common-css.mjs --apply    # 実際にリネーム
 *   オプション: --dist <path> / --pages <path> / --assets <name>（既定 dist / src/pages / _astro）
 *
 * ■ 他案件への流用
 *   このファイルをコピーし、astro.config.mjs の integrations 末尾に
 *   renameCommonCssIntegration() を追加するだけ（他のリネーム処理より後ろに置く）。
 *   ページ置き場（srcDir）と成果物置き場（build.assets）は astro:config:done で
 *   Astro の設定から自動取得するため、既定値以外にしている案件でも引数指定は不要。
 *   前提は「静的ビルド」かつ「assetFileNames から [hash] を外している」こと。
 *   ハッシュ付き（Astro 既定）の案件では紛らわしい名前が出ないため、入れても何もしない。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** 全ページに対する参照率がこの値以上なら「サイト全体共通」とみなす */
const SITE_WIDE_RATIO = 0.5;
/** リネーム後のベース名（2つ目以降は common-2, common-3 …） */
const COMMON_BASE_NAME = 'common';
/** 参照書き換え対象の拡張子 */
const REWRITE_EXTS = new Set(['.html', '.css', '.js']);
/** ビルド成果物の置き場（Astro の build.assets 既定値）。案件側で変更している場合は引数で渡す */
const DEFAULT_ASSETS_DIR = '_astro';

/** @param {string} p */
const toPosix = (p) => p.split(path.sep).join('/');

/** @param {string} str 正規表現に埋め込むためのエスケープ */
const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Astro の css-asset-name.js の prettifyBaseName と同じ
/** @param {string} str */
const prettifyBaseName = (str) => str.replace(/[.[\]]/g, '_').replace(/_+/g, '_');

/**
 * Astro の createSlugger と同じ規則で、ページファイルから CSS チャンク名のキーを作る。
 * 末尾から最大2階層を "-" で連結する（例: src/pages/analysis/automobile.astro -> analysis-automobile）
 * @param {string} pageFile ページファイルの絶対パス
 * @param {string} pagesRoot src/pages の絶対パス
 */
const slugForPage = (pageFile, pagesRoot) => {
  const rootPosix = toPosix(path.resolve(pagesRoot));
  let dir = path.resolve(pageFile);
  let key = '';
  for (let i = 0; i < 2; i++) {
    if (toPosix(dir) === rootPosix) break;
    const name = prettifyBaseName(path.parse(path.basename(dir)).name);
    key = key.length ? `${name}-${key}` : name;
    dir = path.dirname(dir);
  }
  return key;
};

const PAGE_EXTS = new Set(['.astro', '.md', '.mdx', '.html']);

/**
 * src/pages を走査して、Astro が CSS チャンク名に使い得る名前の集合を作る。
 * "_" 始まりのファイル / ディレクトリはルートではないので除外する。
 * @param {string} pagesRoot
 * @returns {Set<string>}
 */
export const collectPageSlugs = (pagesRoot) => {
  /** @type {Set<string>} */
  const slugs = new Set();
  if (!fs.existsSync(pagesRoot)) return slugs;

  /** @param {string} current */
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name.startsWith('_')) continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!entry.isFile()) continue;
      if (!PAGE_EXTS.has(path.extname(entry.name).toLowerCase())) continue;
      slugs.add(slugForPage(full, pagesRoot));
    }
  };
  walk(pagesRoot);
  return slugs;
};

/**
 * dist 配下の HTML を列挙する
 * @param {string} distDir
 */
const collectHtmlFiles = (distDir) => {
  /** @type {string[]} */
  const files = [];
  /** @param {string} current */
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) files.push(full);
    }
  };
  walk(distDir);
  return files;
};

/**
 * 参照元パス群の共通の親ディレクトリ（dist 相対）を返す。dist 直下まで散っていれば ""。
 * @param {string[]} relDirs
 */
const commonAncestorDir = (relDirs) => {
  if (relDirs.length === 0) return '';
  let common = relDirs[0].split('/').filter(Boolean);
  for (const rel of relDirs.slice(1)) {
    const segs = rel.split('/').filter(Boolean);
    let i = 0;
    while (i < common.length && i < segs.length && common[i] === segs[i]) i++;
    common = common.slice(0, i);
    if (common.length === 0) break;
  }
  return common.join('/');
};

/**
 * dist を解析して、ページ由来名の CSS ごとに参照状況をまとめる。
 * @param {string} distDir
 * @param {string} pagesRoot
 * @param {string} [assetsDir] ビルド成果物の置き場（既定 "_astro"）
 */
export const analyze = (distDir, pagesRoot, assetsDir = DEFAULT_ASSETS_DIR) => {
  const astroDir = path.join(distDir, assetsDir);
  const slugs = collectPageSlugs(pagesRoot);
  const htmlFiles = collectHtmlFiles(distDir);

  /** @type {Map<string, string[]>} cssファイル名 -> 参照元HTML（dist相対） */
  const refs = new Map();
  for (const html of htmlFiles) {
    const text = fs.readFileSync(html, 'utf8');
    const rel = toPosix(path.relative(distDir, html));
    /** @type {Set<string>} */
    const found = new Set();
    for (const m of text.matchAll(new RegExp(`${escapeRegExp(assetsDir)}/([^"'()\\s]+\\.css)`, 'g'))) {
      // assetsDir 直下のCSSのみ対象（chunks/ 配下などは除外）
      if (!m[1].includes('/')) found.add(m[1]);
    }
    for (const name of found) {
      if (!refs.has(name)) refs.set(name, []);
      refs.get(name).push(rel);
    }
  }

  const cssFiles = fs.existsSync(astroDir)
    ? fs
        .readdirSync(astroDir, { withFileTypes: true })
        .filter((e) => e.isFile() && e.name.endsWith('.css'))
        .map((e) => e.name)
    : [];

  const entries = cssFiles.map((name) => {
    const base = path.basename(name, '.css');
    // 衝突連番（-1, -2 …）を外した名前でもページ名と照合する
    const stripped = base.replace(/-\d+$/, '');
    const pageDerived = slugs.has(base) || slugs.has(stripped);
    const referrers = refs.get(name) ?? [];
    const scope = commonAncestorDir(referrers.map((r) => path.posix.dirname(r)));
    return {
      name,
      size: fs.statSync(path.join(astroDir, name)).size,
      pageDerived,
      refCount: referrers.length,
      ratio: htmlFiles.length ? referrers.length / htmlFiles.length : 0,
      /** 参照元が収まっているディレクトリ（"" ならサイト全体に散っている） */
      scope,
    };
  });

  const candidates = entries
    .filter((e) => e.pageDerived && e.scope === '' && e.ratio >= SITE_WIDE_RATIO)
    // 並び順を決定的にする（参照数の多い順 → サイズの大きい順 → 名前順）
    .sort((a, b) => b.refCount - a.refCount || b.size - a.size || a.name.localeCompare(b.name));

  return { totalPages: htmlFiles.length, entries, candidates, cssFiles };
};

/**
 * 判定と実リネーム。dryRun 時はファイルを書き換えない。
 * @param {{ distDir: string, pagesRoot: string, assetsDir?: string, dryRun?: boolean, log?: (msg: string) => void }} options
 */
export const renameCommonCss = ({
  distDir,
  pagesRoot,
  assetsDir = DEFAULT_ASSETS_DIR,
  dryRun = false,
  log = console.log,
}) => {
  const astroDir = path.join(distDir, assetsDir);
  if (!fs.existsSync(astroDir)) {
    log(`[common-css] ${toPosix(path.relative(distDir, astroDir)) || assetsDir} が無いのでスキップします`);
    return new Map();
  }

  const { totalPages, entries, candidates, cssFiles } = analyze(distDir, pagesRoot, assetsDir);

  // ページ名由来のCSSは、対象外のものも含めて毎回出す（連番のズレに気付けるようにする）
  const pageDerived = entries
    .filter((e) => e.pageDerived && e.refCount > 1)
    .sort((a, b) => b.refCount - a.refCount || a.name.localeCompare(b.name));
  if (pageDerived.length > 0) {
    log(`[common-css] ページ名由来で複数ページから参照されているCSS（全 ${totalPages} ページ）:`);
    for (const e of pageDerived) {
      const target = candidates.includes(e) ? 'RENAME' : `keep (scope: ${e.scope || 'site-wide'})`;
      log(`[common-css]   ${e.name} — ${e.refCount} pages (${(e.ratio * 100).toFixed(1)}%) — ${target}`);
    }
  }

  if (candidates.length === 0) {
    log('[common-css] リネーム対象はありません');
    return new Map();
  }

  const taken = new Set(cssFiles);
  /** @type {Map<string, string>} old -> new */
  const renames = new Map();
  let index = 0;
  for (const candidate of candidates) {
    index += 1;
    let target = index === 1 ? `${COMMON_BASE_NAME}.css` : `${COMMON_BASE_NAME}-${index}.css`;
    // 既存ファイルと衝突する場合は連番を進める
    let n = index;
    while (taken.has(target)) {
      n += 1;
      target = `${COMMON_BASE_NAME}-${n}.css`;
    }
    renames.set(candidate.name, target);
    taken.delete(candidate.name);
    taken.add(target);
  }

  for (const [oldName, newName] of renames) {
    log(`[common-css] ${dryRun ? '(dry-run) ' : ''}rename: ${oldName} -> ${newName}`);
  }
  if (dryRun) return renames;

  for (const [oldName, newName] of renames) {
    fs.renameSync(path.join(astroDir, oldName), path.join(astroDir, newName));
  }

  // 参照の書き換え。長い名前から置換して部分一致の取り違えを防ぐ
  const ordered = [...renames.entries()].sort((a, b) => b[0].length - a[0].length);
  let rewritten = 0;
  /** @param {string} current */
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!entry.isFile()) continue;
      if (!REWRITE_EXTS.has(path.extname(entry.name).toLowerCase())) continue;

      let text = fs.readFileSync(full, 'utf8');
      let changed = false;
      for (const [oldName, newName] of ordered) {
        if (text.includes(oldName)) {
          text = text.split(oldName).join(newName);
          changed = true;
        }
      }
      if (changed) {
        fs.writeFileSync(full, text);
        rewritten += 1;
      }
    }
  };
  walk(distDir);
  log(`[common-css] 参照を書き換えたファイル: ${rewritten}`);

  return renames;
};

/**
 * Astro インテグレーション。他のリネーム処理（fixAstroAssetNames など）の後、
 * つまりファイル名が確定した後に実行する。
 *
 * pagesRoot / assetsDir は未指定なら astro:config:done で Astro の設定
 * （srcDir / build.assets）から自動で解決するので、通常は引数不要。
 * @param {{ pagesRoot?: string, assetsDir?: string }} [options]
 */
export const renameCommonCssIntegration = ({ pagesRoot, assetsDir } = {}) => {
  let resolvedPagesRoot = pagesRoot ? path.resolve(pagesRoot) : undefined;
  let resolvedAssetsDir = assetsDir;

  return {
    name: 'rename-common-css',
    hooks: {
      // 案件ごとの設定を Astro から受け取る（build.assets を変更していても追従する）
      'astro:config:done': (/** @type {{ config: any }} */ { config }) => {
        resolvedAssetsDir ??= config?.build?.assets || DEFAULT_ASSETS_DIR;
        if (!resolvedPagesRoot && config?.srcDir) {
          resolvedPagesRoot = fileURLToPath(new URL('./pages', config.srcDir));
        }
      },
      'astro:build:done': async (/** @type {{ dir: URL }} */ { dir }) => {
        renameCommonCss({
          distDir: fileURLToPath(dir),
          pagesRoot: resolvedPagesRoot ?? path.resolve('./src/pages'),
          assetsDir: resolvedAssetsDir ?? DEFAULT_ASSETS_DIR,
        });
      },
    },
  };
};

// 単体実行時（node scripts/rename-common-css.mjs）
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2);
  const getOpt = (/** @type {string} */ name, /** @type {string} */ fallback) => {
    const i = argv.indexOf(name);
    return i !== -1 && argv[i + 1] ? argv[i + 1] : fallback;
  };
  renameCommonCss({
    distDir: path.resolve(getOpt('--dist', 'dist')),
    pagesRoot: path.resolve(getOpt('--pages', 'src/pages')),
    assetsDir: getOpt('--assets', DEFAULT_ASSETS_DIR),
    dryRun: !argv.includes('--apply'),
  });
}
