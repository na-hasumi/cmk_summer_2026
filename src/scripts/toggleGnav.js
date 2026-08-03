import getHeaderH from './getHeaderH';
import getMq from './getMq';
import { lockScroll, unlockScroll, markScrollable } from './scroll';

// ハンバーガーメニュー
const toggleGnav = () => {
    const trigger = document.querySelector('.js_menubar'); //メニューバー
    const target = document.querySelector('.js_gnav'); //グロナビ
    if (!trigger || !target) return;

    /**
     * グロナビ展開後の高さを設定
    */
    const setTargetH = () => {
        const headerH = getHeaderH();
        const endHeight = `${window.innerHeight - headerH}px`; //画面の高さ - ヘッダーの高さ

        // 展開後の高さをカスタムプロパティに設定
        target.style.setProperty('--end-height', endHeight);
    }

    setTargetH();
    window.addEventListener('resize', setTargetH);

    // グロナビが画面より高い場合に中身をスクロールできるようにする
    // （Lenis にホイールを奪われるのを防ぐ）
    target.classList.add('js_scrollable');
    markScrollable(target);

    /**
     * スクロール位置に応じてヘッダーの背景状態を更新する
     * body を固定しないので window.scrollY をそのまま参照できる
    */
    const updateHeaderBg = () => {
        const header = document.querySelector('.js_header');
        if (!header) return;

        requestAnimationFrame(() => {
            if (window.scrollY > 100) {
                header.classList.add('is_bg');
            } else {
                header.classList.remove('is_bg');
            }
        });
    }

    // 開く
    const open = () => {
        trigger.classList.add('is_active');
        target.classList.add('is_show');
        lockScroll(); // 背面スクロールを止める（Lenis の停止も scroll.js が行う）
        updateHeaderBg();
    }

    // 閉じる
    const close = () => {
        if (!trigger.classList.contains('is_active')) return;

        trigger.classList.remove('is_active');
        target.classList.remove('is_show');
        unlockScroll();
        updateHeaderBg();
    }

    // トグル
    const toggle = () => {
        // 開く時
        if (!trigger.classList.contains('is_active')) {
            open();
        // 閉じる時
        } else {
            close();
        }
    }
    // 開閉関数をクリックイベントに登録
    trigger.addEventListener('click', toggle);

    // グロナビにページ内リンクがある場合
    const anchorLink = () => {
        // グロナビ内のhref="#"のaタグを取得
        const anchorList = target.querySelectorAll('a[href^="#"]');
        if (!anchorList || anchorList.length === 0) return;

        // クリックイベントを追加
        anchorList.forEach(anchor => {
            anchor.addEventListener('click', () => {
                // PCでは発火しない
                const mq = getMq();
                if (mq === 'lg' || mq === 'xl') return;
                close(); //グロナビを閉じる
            });
        });
    }
    anchorLink();

    
    /**
     * グロナビを開いた状態でメディアクエリが変わった時lg以上なら閉じる
    */
    const closeOnMq = () => {
        const mq = getMq();
        if (mq === 'lg' || mq === 'xl') close();
    }
    window.addEventListener('resize', closeOnMq);

    /**
     * 開閉アニメーションを有効化する（初回描画が終わってから）
     *
     * SPグロナビの「閉じた状態」はSP用メディアクエリの中だけで定義されているため、
     * 読込直後にスタイルが再計算される（adjustViewport.js の viewport メタ差し替えで
     * iOS Safari がメディアクエリを再評価する等）と visible → hidden が transition で走り、
     * 「一瞬表示されてから隠れる」ように見えてしまう。
     * CSS 側の既定を transition:none にし、描画が落ち着いてからここで有効化する。
    */
    requestAnimationFrame(() => {
        requestAnimationFrame(() => target.classList.add('is_ready'));
    });
}

export default toggleGnav