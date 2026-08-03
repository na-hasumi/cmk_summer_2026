import getHeaderH from '@scripts/getHeaderH';
import { scrollToEl } from '@scripts/scroll';

/**
 * スムーススクロール（ページ内アンカー）
 *
 * クリックは document への 1 回だけの委譲で処理する。
 * 個々の a タグに addEventListener しないので、resize や DOM の後差しで
 * ハンドラが多重登録されることがない。
 *
 * @param {Object} options
 * @param {boolean} options.headerIsFixed - ヘッダーが追従するか
 * @param {number} options.extraOffset - 追加で上にずらす量（px）
*/
const smoothScroll = ({ headerIsFixed = true, extraOffset = 0 } = {}) => {
    // ヘッダー分の補正。クリックの都度計算するのでリサイズ後もズレない
    const getOffset = () => {
        const headerH = headerIsFixed ? getHeaderH() : 0;
        return -headerH - extraOffset;
    };

    // 同一ページ内のアンカーなら対象の要素を返す
    const getTargetEl = (link) => {
        const href = link.getAttribute('href');
        if (!href) return null;

        let hash = '';

        if (href.startsWith('#')) {
            hash = href.slice(1);
        } else {
            // 別ページへのリンクは通常遷移に任せる
            let linkUrl;
            try {
                linkUrl = new URL(href, window.location.href);
            } catch (e) {
                return null;
            }
            if (linkUrl.origin !== window.location.origin) return null;
            if (linkUrl.pathname !== window.location.pathname) return null;
            hash = linkUrl.hash.slice(1);
        }

        if (!hash) return null;
        return document.getElementById(decodeURIComponent(hash));
    };

    // クリック（document へ 1 回だけ登録）
    document.addEventListener('click', (e) => {
        const link = e.target.closest?.('a[href*="#"]');
        if (!link) return;

        // 別タブで開くリンクは対象外
        if (link.target && link.target !== '_self') return;
        // ポップアップのトリガーは popup.js が処理する
        if (link.hasAttribute('data-popup-id')) return;

        const targetEl = getTargetEl(link);
        if (!targetEl) return;

        // 内側スクロール領域の中にある要素は、ウィンドウを動かすと意図とずれるので対象外
        if (targetEl.closest('.js_scrollable')) return;

        e.preventDefault();
        scrollToEl(targetEl, { offset: getOffset() });
    });

    // 読み込み時にURLのハッシュがある場合、レイアウト確定後に位置を合わせる
    const scrollToHashOnLoad = () => {
        const hash = window.location.hash;
        if (!hash) return;

        const targetEl = document.getElementById(decodeURIComponent(hash.slice(1)));
        if (!targetEl) return;

        // 画像などの読み込みでレイアウトが動くため、確定してから即時移動する
        requestAnimationFrame(() => {
            scrollToEl(targetEl, { offset: getOffset(), immediate: true });
        });
    };

    if (document.readyState === 'complete') {
        scrollToHashOnLoad();
    } else {
        window.addEventListener('load', scrollToHashOnLoad, { once: true });
    }
}

export default smoothScroll
