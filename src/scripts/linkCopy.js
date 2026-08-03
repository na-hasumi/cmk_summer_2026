const balloonTimerMap = new WeakMap();

export const runLinkCopy = async (balloon = null) => {
    try {
        await navigator.clipboard.writeText(window.location.href);
    } catch {
        const textarea = document.createElement('textarea');
        textarea.value = window.location.href;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
    }

    if (!balloon) return;

    const timer = balloonTimerMap.get(balloon);
    if (timer) clearTimeout(timer);
    balloon.classList.add('is_visible');
    const nextTimer = setTimeout(() => {
        balloon.classList.remove('is_visible');
    }, 2000);
    balloonTimerMap.set(balloon, nextTimer);
};

export const runMeatballMenuCopy = async () => {
    await runLinkCopy();
};

const linkCopy = () => {
    const btn = document.querySelector('.js_link_copy');
    if (!btn) return;

    const balloon = btn.closest('.share_item')?.querySelector('.copy_balloon');
    btn.addEventListener('click', () => {
        runLinkCopy(balloon);
    });
};

export default linkCopy;
