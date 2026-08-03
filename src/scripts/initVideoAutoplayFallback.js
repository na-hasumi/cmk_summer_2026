/**
 * Autoplay失敗時に動画を非表示にして静止画へフォールバックする。
 * 低電力モードなどでplay()がrejectされたケースを吸収する共通処理。
 */
export default function initVideoAutoplayFallback(options = {}) {
	const {
		containerSelector,
		videoSelector = 'video',
		loadingState = 'loading',
		playingState = 'playing',
		fallbackState = 'fallback',
		timeoutMs = 2000,
	} = options;

	if (!containerSelector) return;

	const containers = Array.from(document.querySelectorAll(containerSelector));
	if (!containers.length) return;

	containers.forEach((container) => {
		const videoEls = Array.from(container.querySelectorAll(videoSelector));
		if (!videoEls.length) {
			container.dataset.videoState = fallbackState;
			return;
		}

		const activeVideo = videoEls.find((videoEl) => window.getComputedStyle(videoEl).display !== 'none') || videoEls[0];

		const toFallback = () => {
			container.dataset.videoState = fallbackState;
			activeVideo.pause();
		};

		container.dataset.videoState = loadingState;
		activeVideo.muted = true;
		activeVideo.playsInline = true;

		const tryAutoplay = () => {
			const playPromise = activeVideo.play();
			if (playPromise && typeof playPromise.then === 'function') {
				playPromise
					.then(() => {
						container.dataset.videoState = playingState;
					})
					.catch(() => {
						toFallback();
					});
				return;
			}
			container.dataset.videoState = playingState;
		};

		if (activeVideo.readyState >= 2) {
			tryAutoplay();
		} else {
			activeVideo.addEventListener('loadeddata', tryAutoplay, { once: true });
			activeVideo.addEventListener('error', toFallback, { once: true });
			window.setTimeout(() => {
				if (container.dataset.videoState === loadingState) {
					toFallback();
				}
			}, timeoutMs);
		}
	});
}
