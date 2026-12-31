// Background service worker for Clock Tab extension

// Handle extension icon click
chrome.action.onClicked.addListener(() => {
  // Open newtab.html in a new tab
  chrome.tabs.create({
    url: chrome.runtime.getURL('newtab.html')
  });
});

// Comet ignores chrome_url_overrides and always loads Perplexity in new tabs,
// so send those tabs to our page instead. Comet identifies itself as Chrome, so
// detect it by behaviour: a new tab finished loading without our page in it.
const NEW_TAB_URL = 'chrome://newtab/';

function openClock(tabId) {
  // The tab may already be closed; nothing to do then
  chrome.tabs.update(tabId, { url: chrome.runtime.getURL('newtab.html') }).catch(() => {});
}

async function isOverrideIgnored() {
  const { overrideIgnored } = await chrome.storage.local.get('overrideIgnored');
  return overrideIgnored === true;
}

chrome.tabs.onCreated.addListener(async (tab) => {
  if ((tab.pendingUrl || tab.url) === NEW_TAB_URL && await isOverrideIgnored()) {
    openClock(tab.id);
  }
});

// First new tab after installing: find out whether the override worked
chrome.tabs.onUpdated.addListener(async (tabId, change, tab) => {
  if (change.status !== 'complete' || tab.url !== NEW_TAB_URL || tab.incognito) return;
  const contexts = await chrome.runtime.getContexts({ contextTypes: ['TAB'] });
  if (contexts.some((context) => context.tabId === tabId)) return;
  await chrome.storage.local.set({ overrideIgnored: true });
  openClock(tabId);
});

// Tabs opened with the browser can appear before this worker is running
chrome.runtime.onStartup.addListener(async () => {
  if (!await isOverrideIgnored()) return;
  const tabs = await chrome.tabs.query({ url: NEW_TAB_URL });
  tabs.forEach((tab) => openClock(tab.id));
});
