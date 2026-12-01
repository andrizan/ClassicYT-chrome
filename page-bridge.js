'use strict';
/* Runs in the page's own JavaScript world (MAIN) at document_start. A few changes need YouTube's objects, which the
   other content scripts can't reach from their isolated world: the two worlds only share the DOM.
   The content scripts ask for these changes with 'redux-*' DOM events that carry a string detail. Event dispatch is
   synchronous, so the handler below has already run when dispatchEvent returns. A handler that returns a value
   answers with a 'redux-reply' event on the same target. Everything stays in this closure, so the page gets no
   globals. */
(() => {
	//taken before any page script runs, so later patches of these by the page don't matter
	const { addEventListener, dispatchEvent } = EventTarget.prototype;
	const { parse, stringify } = JSON;
	const PageCustomEvent = CustomEvent;

	function handle(type, handler) {
		//capture: the requests don't bubble, and are dispatched on the element they are about
		addEventListener.call(document, type, event => {
			let reply;
			try {
				reply = handler(event.target, String(event.detail ?? ''));
			} catch (error) {
				console.error('ClassicYT:', error);
			}
			if (reply !== undefined) dispatchEvent.call(event.target, new PageCustomEvent('redux-reply', { detail: reply }));
		}, true);
	}

	/* YouTube picks its icon set from this experiment flag while it boots, so the flag has to be flipped before the
	   app starts. Polling stops as soon as the config exists. */
	handle('redux-old-icons', () => {
		const deadline = Date.now() + 15000;
		const disableSystemIcons = () => {
			const flags = window.yt?.config_?.EXPERIMENT_FLAGS;
			if (!flags) return false;
			flags.kevlar_system_icons = false;
			return true;
		};
		if (disableSystemIcons()) return;
		const timer = setInterval(() => {
			if (disableSystemIcons() || Date.now() > deadline) clearInterval(timer);
		}, 10);
	});

	/* The player lays itself out for the size it believes it has. This tells it the real one.
	   Detail: {"width", "height", "reset"}, sent to #movie_player. The attempts limit keeps this from fighting the
	   player in a loop if it never reports the requested size. */
	const lastSync = { width: 0, height: 0, attempts: 0, time: 0 };
	handle('redux-player-size', (player, detail) => {
		const { width, height, reset } = parse(detail);
		const now = Date.now();
		if (reset || lastSync.width !== width || lastSync.height !== height || now - lastSync.time > 2000) {
			Object.assign(lastSync, { width, height, attempts: 0 });
		}
		if (typeof player.setInternalSize !== 'function') return;
		const current = typeof player.getPlayerSize === 'function' ? player.getPlayerSize() : null;
		const matches = current && Math.abs(current.width - width) <= 1 && Math.abs(current.height - height) <= 1;
		if (!matches && lastSync.attempts < 5) {
			lastSync.attempts++;
			lastSync.time = now;
			player.setInternalSize(width, height);
		}
	});

	/* Answers with the icon names YouTube gives the buttons below the player in its own data, in the order of the
	   buttons. The names don't depend on the UI language. Sent to #above-the-fold ytd-menu-renderer.
	   Reply: {"flexible": [...], "topLevel": [...]}. */
	handle('redux-menu-icons', menu => {
		const data = menu.data;
		const icons = (items, iconOf) => Array.from(items || [], item => iconOf(item) ?? null);
		return stringify({
			flexible: icons(data?.flexibleItems, item => item?.menuFlexibleItemRenderer?.topLevelButton?.buttonViewModel?.iconName),
			topLevel: icons(data?.topLevelButtons, item => item?.buttonViewModel?.iconName)
		});
	});
})();
