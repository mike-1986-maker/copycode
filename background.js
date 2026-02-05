function buildSearchUrl(query) {
  return `https://duckduckgo.com/lite/?q=${encodeURIComponent(query)}`;
}

async function fetchSearchResults(query) {
  const url = buildSearchUrl(query);
  const response = await fetch(url, { credentials: 'omit' });
  if (!response.ok) {
    throw new Error(`Search request failed (${response.status})`);
  }
  const html = await response.text();
  return html;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'BETTERDEAL_SEARCH') {
    return;
  }

  fetchSearchResults(message.query)
    .then((html) => sendResponse({ ok: true, html }))
    .catch((error) =>
      sendResponse({ ok: false, error: error?.message || 'Search failed' })
    );

  return true;
});
