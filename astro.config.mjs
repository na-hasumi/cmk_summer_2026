// @ts-check
import { BASE_HOST, BASE_DIR } from './src/consts.js';
import { defineConfig } from 'astro/config';
import fs from 'fs';
import path from 'path';

// path
const baseUrl = new URL(BASE_DIR, BASE_HOST).toString();

// SCSS変数ファイルを生成するプラグイン
// src/styles/global/_variables.scss は手で編集しないこと（ここで毎回上書きされる）
const generateScssVariables = () => {
  return {
    name: 'generate-scss-variables',
    buildStart() {
      const variablesContent = `// 動的に生成される変数ファイル
// このファイルはビルド時に astro.config.mjs の設定から生成されます
$app-base-path: '${BASE_DIR}';
`;
      const variablesPath = path.resolve('./src/styles/global/_variables.scss');
      fs.writeFileSync(variablesPath, variablesContent);
    }
  };
};

// https://astro.build/config
export default defineConfig({
  site: baseUrl,
  outDir: './dist' + BASE_DIR,
  base: BASE_DIR,
  trailingSlash: 'ignore',
  scopedStyleStrategy: 'class', //CSSスコープの方法
  devToolbar: {
    enabled: false // Astro Dev Toolbar（メニューバー）を非表示
  },
  vite: {
    plugins: [generateScssVariables()],
    resolve: {
      alias: {
        '@components': '/src/components',
        '@layouts': '/src/layouts',
        '@styles': '/src/styles',
        '@scripts': '/src/scripts',
        '@pages': '/src/pages',
      }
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
