import { runMeatballMenuCopy } from '@scripts/linkCopy';

const shareMeatballMenu = () => {
    const trigger = document.querySelector('.share_item_meatball_menu');
    if (!trigger) return;

    const SHARE_POPUP_ID = 'share-meatball-menu-popup';
    const MENU_TEMPLATE_ID = 'share-meatball-menu-template';
    const POPUP_TEMPLATE_ID = 'share-meatball-popup-template';
    const isSp = () => window.innerWidth <= 991;

    let menu = null;
    let isOpen = false;
    let copyLabelTimer = null;

    const createMenu = () => {
        const container = document.createElement('div');
        container.className = 'share_meatball_menu';
        container.setAttribute('role', 'menu');
        container.setAttribute('aria-hidden', 'true');
        const template = document.getElementById(MENU_TEMPLATE_ID);
        if (template && template instanceof HTMLTemplateElement) {
            container.appendChild(template.content.cloneNode(true));
        }

        const parent = trigger.closest('.share_item') || trigger.parentElement;
        parent.appendChild(container);

        container.addEventListener('click', (event) => {
            const target = event.target.closest('.share_meatball_menu_item');
            if (!target) return;

            if (target.getAttribute('data-share-type') === 'copy') {
                event.preventDefault();
                handleCopy(target);
            }
        });

        menu = container;
    };

    const createPopupMenu = () => {
        const existing = document.getElementById(SHARE_POPUP_ID);
        if (existing) return;
        const template = document.getElementById(POPUP_TEMPLATE_ID);
        if (!(template && template instanceof HTMLTemplateElement)) return;
        const content = template.content.firstElementChild;
        if (!(content && content instanceof HTMLElement)) return;

        const container = content.cloneNode(true);
        container.id = SHARE_POPUP_ID;

        const parent = trigger.closest('.share') || document.body;
        parent.appendChild(container);
    };

    const openMenu = () => {
        if (!menu) {
            createMenu();
        }

        if (!menu) return;

        menu.classList.add('is_open');
        menu.setAttribute('aria-hidden', 'false');
        trigger.setAttribute('aria-expanded', 'true');
        isOpen = true;

        document.addEventListener('click', handleDocumentClick);
        document.addEventListener('keydown', handleKeydown);
    };

    const closeMenu = () => {
        if (!menu) return;

        menu.classList.remove('is_open');
        menu.setAttribute('aria-hidden', 'true');
        trigger.setAttribute('aria-expanded', 'false');
        isOpen = false;

        document.removeEventListener('click', handleDocumentClick);
        document.removeEventListener('keydown', handleKeydown);
    };

    const toggleMenu = () => {
        if (isOpen) {
            closeMenu();
        } else {
            openMenu();
        }
    };

    const handleDocumentClick = (event) => {
        if (!menu) return;
        if (menu.contains(event.target) || trigger.contains(event.target)) return;
        closeMenu();
    };

    const handleKeydown = (event) => {
        if (event.key === 'Escape') {
            closeMenu();
        }
    };

    const showCopiedLabel = (clickedEl) => {
        const label = clickedEl?.querySelector?.('.share_meatball_menu_label');
        if (!label) return;

        clearTimeout(copyLabelTimer);
        const original =
            label.textContent !== 'コピーしました' ? label.textContent : 'リンクをコピー';
        label.textContent = 'コピーしました';

        copyLabelTimer = setTimeout(() => {
            label.textContent = original;
        }, 1000);
    };

    const handleCopy = (clickedEl) => {
        runMeatballMenuCopy().then(() => {
            showCopiedLabel(clickedEl);
        });
    };

    // popup.js は target を cloneNode して置き換えるため、
    // createPopupMenu() で付与したイベントは失われる。
    // そのため、モーダル側は document 委譲でクリックを拾う。
    const handlePopupCopyClick = (event) => {
        const popupRoot = document.getElementById(SHARE_POPUP_ID);
        if (!(popupRoot instanceof HTMLElement)) return;

        const target = event.target.closest('.share_meatball_menu_item');
        if (!(target instanceof HTMLElement)) return;
        if (!popupRoot.contains(target)) return;

        if (target.getAttribute('data-share-type') !== 'copy') return;

        event.preventDefault();
        event.stopPropagation();
        handleCopy(target);
    };

    const handleDesktopTriggerClick = (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        event.stopPropagation();
        toggleMenu();
    };

    trigger.setAttribute('type', 'button');
    createPopupMenu();
    trigger.setAttribute('data-popup-id', SHARE_POPUP_ID);
    trigger.setAttribute('aria-haspopup', 'true');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', (event) => {
        if (isSp()) return;
        handleDesktopTriggerClick(event);
    }, true);
    document.addEventListener('click', handlePopupCopyClick);
    window.addEventListener('resize', () => {
        if (isSp() && isOpen) {
            closeMenu();
        }
    });
};

export default shareMeatballMenu;

