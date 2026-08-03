import { lockScroll, unlockScroll } from '@scripts/scroll';

/**
 * ポップアップ等出現時にbodyを固定
 * 実処理は scroll.js が持つ（Lenis の停止・再開もそちらで面倒を見る）。
 * @param {string} type - 開く時は'open'、閉じる時は'close'
*/
const fixBody = (type = 'open') => {
    if (type === 'open') {
        lockScroll();
    } else if (type === 'close') {
        unlockScroll();
    }
}

export default fixBody;
