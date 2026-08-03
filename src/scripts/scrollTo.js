import { scrollToPos } from '@scripts/scroll';

/**
 * スクロール関数
 * 実処理は scroll.js が持つ。慣性スクロールの有無で呼び分ける必要はない。
 * @param {Number} endPos 遷移先の数値
 * @param {Number} duration 遷移にかかる時間（ミリ秒）
*/
const scrollTo = (endPos = 0, duration = 800) => {
    scrollToPos(endPos, { duration });
}

export default scrollTo;
