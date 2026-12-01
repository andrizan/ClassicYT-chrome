/* Service worker: shows the changelog right after an install and, after an update, the next time YouTube is visited.
   It keeps no state between events: the pending update is a flag in storage.local, read by initial-setup.js. */
const QUEUE_KEY = 'queueDisplayChangelog';

function openChangelog(reason) {
	return chrome.tabs.create({ url: chrome.runtime.getURL(`changelog.html#${reason}`) });
}

async function showQueuedChangelog() {
	//several YouTube tabs may ask at once; only the first one still finds the flag
	const { [QUEUE_KEY]: queued } = await chrome.storage.local.get(QUEUE_KEY);
	if (!queued) return;
	await chrome.storage.local.remove(QUEUE_KEY);
	const { reduxSettings } = await chrome.storage.sync.get('reduxSettings');
	if (!reduxSettings || reduxSettings.showChangelog) await openChangelog('update');
}

let pendingChangelog = null; //only merges requests that arrive together, nothing that has to outlive the worker

chrome.runtime.onInstalled.addListener(({ reason }) => {
	if (reason === chrome.runtime.OnInstalledReason.INSTALL) {
		openChangelog('install').catch(console.error);
	} else if (reason === chrome.runtime.OnInstalledReason.UPDATE) {
		chrome.storage.local.set({ [QUEUE_KEY]: true }).catch(console.error);
	}
});

chrome.runtime.onMessage.addListener(request => {
	if (request?.message !== 'displayChangelog') return;
	pendingChangelog ??= showQueuedChangelog()
		.catch(console.error)
		.finally(() => { pendingChangelog = null; });
});
