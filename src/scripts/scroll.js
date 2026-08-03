import Lenis from 'lenis';

/**
 * スクロール制御の唯一の窓口
 *
 * このファイル以外で Lenis インスタンス・window.scrollTo を直接触らないこと。
 * 慣性スクロールの有無に関わらず同じ API で動くので、呼び出し側に分岐は不要。
 *
 * - initScroll()      … 初期化（他のどのスクリプトより先に呼ぶ）
 * - scrollToPos()     … 座標へスクロール
 * - scrollToEl()      … 要素へスクロール
 * - lockScroll()      … 背面スクロールを止める（モーダル・グロナビ用）
 * - unlockScroll()    … ロック解除
 * - markScrollable()  … 内側スクロール領域を Lenis の対象外にする
 */

// 内側スクロール領域の目印。ここに付けた要素は Lenis がホイールを奪わない
const SCROLLABLE_SELECTOR = '.js_scrollable';
// スクロールアニメーションの既定時間（ミリ秒）
const DEFAULT_DURATION = 800;

let lenis = null; // Lenis インスタンス（慣性スクロール無効時は null のまま）
let rafId = null; // 自前 rAF ループの ID
let lockCount = 0; // ロックの多重呼び出しカウンタ
let savedScroll = 0; // ロック開始時のスクロール位置

// アニメーションを避ける設定になっているか
const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 内側スクロール領域に data-lenis-prevent を付与する
 * モーダルなど後から DOM に足した要素は、追加後にこれを呼ぶ
 * @param {Element|Document} root - 探索の起点
 */
export const markScrollable = (root = document) => {
    if (!root) return;

    // 起点自身が対象の場合
    if (root instanceof Element && root.matches(SCROLLABLE_SELECTOR)) {
        root.setAttribute('data-lenis-prevent', '');
    }

    root.querySelectorAll(SCROLLABLE_SELECTOR).forEach((el) => {
        el.setAttribute('data-lenis-prevent', '');
    });
};

// 自前 rAF ループ
const raf = (time) => {
    if (!lenis) return;
    lenis.raf(time);
    rafId = requestAnimationFrame(raf);
};

const startRaf = () => {
    if (rafId === null) rafId = requestAnimationFrame(raf);
};

/**
 * GSAP ScrollTrigger と同期する
 *
 * Lenis がスクロールを制御しているため、Lenis のスクロールごとに
 * ScrollTrigger を更新しないとピン留めなどが追従しない。
 *
 * 注意点:
 * - `ScrollTrigger.update` を関数参照のまま渡さないこと。Lenis が第1引数を渡すため
 *   `ScrollTrigger.update(reset)` の reset 扱いになる。必ずアロー関数で包む。
 * - Lenis の駆動は自前の rAF ループのままにしている（gsap.ticker には委ねない）。
 * - gsap が入っていないプロジェクトでも動くよう、読み込み失敗は握りつぶす。
 *
 * NOTE: ScrollTrigger を使う機能（gsapPin）を利用しているページが現状ないため、
 * ピン留めの追従までは未検証。実際に使うページを作る際に確認すること。
 */
const syncWithGsap = async () => {
    try {
        const { gsap } = await import('gsap');
        const { ScrollTrigger } = await import('gsap/ScrollTrigger');
        if (!lenis) return;

        gsap.registerPlugin(ScrollTrigger);
        lenis.on('scroll', () => ScrollTrigger.update());
    } catch (e) {
        // gsap が無いプロジェクトでは連携せずそのまま動かす
    }
};

/**
 * スクロール制御を初期化する
 * @param {Object} options
 * @param {boolean} options.smooth - 慣性スクロールを使うか（false でネイティブスクロール）
 */
export const initScroll = ({ smooth = true } = {}) => {
    // 慣性スクロールの有無に関わらず、内側スクロール領域の目印は付けておく
    markScrollable();

    // 無効時は Lenis を生成せず、ネイティブスクロールで全機能が動く
    if (!smooth || prefersReducedMotion()) return;

    lenis = new Lenis({ autoRaf: false });
    startRaf();
    syncWithGsap();
};

// 慣性スクロールが有効かどうか（デバッグ・条件分岐が本当に必要な場合のみ）
export const isSmoothScroll = () => lenis !== null;

// フォールバック用のイージング付きスクロール
const nativeScrollTo = (endPos, duration) => {
    const startPos = window.scrollY;
    const distance = endPos - startPos;
    let startTime = null;

    const easeInOutQuad = (t, b, c, d) => {
        t /= d / 2;
        if (t < 1) return (c / 2) * t * t + b;
        t--;
        return (-c / 2) * (t * (t - 2) - 1) + b;
    };

    const animation = (currentTime) => {
        if (startTime === null) startTime = currentTime;
        const timeElapsed = currentTime - startTime;
        window.scrollTo(0, easeInOutQuad(timeElapsed, startPos, distance, duration));
        if (timeElapsed < duration) requestAnimationFrame(animation);
    };

    requestAnimationFrame(animation);
};

/**
 * 指定座標へスクロールする
 * @param {number} pos - 目的の Y 座標（px）
 * @param {Object} options
 * @param {number} options.duration - かかる時間（ミリ秒）
 * @param {boolean} options.immediate - アニメーションなしで即時移動するか
 */
export const scrollToPos = (pos = 0, { duration = DEFAULT_DURATION, immediate = false } = {}) => {
    const instant = immediate || prefersReducedMotion();

    if (lenis) {
        lenis.scrollTo(pos, {
            duration: duration / 1000, // Lenis は秒単位
            immediate: instant,
            force: true, // ロック中・stop 中でも確実に移動させる
        });
        return;
    }

    if (instant) {
        window.scrollTo(0, pos);
        return;
    }

    nativeScrollTo(pos, duration);
};

/**
 * 指定要素へスクロールする
 * @param {Element} el - 目的の要素
 * @param {Object} options
 * @param {number} options.offset - 位置の補正（px）。ヘッダー分は負の値で渡す
 * @param {number} options.duration - かかる時間（ミリ秒）
 * @param {boolean} options.immediate - アニメーションなしで即時移動するか
 */
export const scrollToEl = (el, { offset = 0, duration = DEFAULT_DURATION, immediate = false } = {}) => {
    if (!el) return;

    const instant = immediate || prefersReducedMotion();

    if (lenis) {
        lenis.scrollTo(el, {
            offset,
            duration: duration / 1000,
            immediate: instant,
            force: true,
        });
        return;
    }

    // Lenis 無効時は座標を自前で算出して同じ結果にする
    const pos = el.getBoundingClientRect().top + window.scrollY + offset;
    scrollToPos(pos, { duration, immediate: instant });
};

/**
 * 背面スクロールを止める（モーダル・グロナビ用）
 *
 * body を position:fixed にする方式は Lenis の内部スクロール位置と同期が取れず
 * 閉じた後に位置が飛ぶため、Lenis を止めたうえで overflow:hidden で抑える。
 * 入れ子で呼ばれてもよいようカウンタで管理する。
 */
export const lockScroll = () => {
    lockCount++;
    if (lockCount > 1) return;

    // is_fixed に position:fixed を当てるプロジェクト CSS が混ざっても
    // 位置が飛ばないよう、開始位置を控えておく
    savedScroll = window.scrollY;

    if (lenis) lenis.stop();

    // スクロールバーが消えることによる横ズレを防ぐ
    const scrollbarW = window.innerWidth - document.documentElement.clientWidth;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    if (scrollbarW > 0) document.body.style.paddingRight = `${scrollbarW}px`;
    document.body.classList.add('is_fixed');
};

// ロックを解除する
export const unlockScroll = () => {
    if (lockCount === 0) return;

    lockCount--;
    if (lockCount > 0) return;

    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    document.body.classList.remove('is_fixed');

    // ロック中に位置がずれていたら戻す
    if (Math.abs(window.scrollY - savedScroll) > 1) {
        window.scrollTo(0, savedScroll);
    }

    // Lenis の内部位置を実際のスクロール位置に合わせ直してから再開する
    // （ここを怠ると再開直後に元の位置へ引き戻される）
    if (lenis) {
        lenis.start();
        lenis.scrollTo(window.scrollY, { immediate: true, force: true });
    }
};

// ロック中かどうか
export const isScrollLocked = () => lockCount > 0;

export default initScroll;
