import debounce from './debounce';

// 画面幅375以下は拡縮
const adjustViewport = () => {
    const func = () => {
        const triggerWidth = 375;
        const viewport = document.querySelector('meta[name="viewport"]');
        // iOS Safari は戻る遷移などで outerWidth が 0 を返すことがある。
        // そのまま判定すると 0 < 375 で拡縮モードに入り、実機幅と無関係に
        // width=375 でレイアウトされてしまうため、0 は「判定不能」として除外する。
        const outerWidth = window.outerWidth || window.innerWidth;
        const value = outerWidth < triggerWidth
            ? `width=${triggerWidth}, target-densitydpi=device-dpi`
            : 'width=device-width, initial-scale=1';
        viewport.setAttribute('content', value);
    }

    const debouncedFunction = debounce(func);
    func(); //初期実行
    window.addEventListener('resize', debouncedFunction, false);
}

export default adjustViewport
