const scanButton = document.getElementById('scanBtn');
const statusEl = document.getElementById('status');
const resultsList = document.getElementById('resultsList');
const titleEl = document.getElementById('productTitle');
const priceEl = document.getElementById('productPrice');
const PRICE_REGEX = /([$€£]|USD|EUR|GBP)\s?([0-9]+(?:[\.,][0-9]{1,2})?)/i;

function formatPrice(price) {
  if (!price) {
    return 'Price: unknown';
  }
  const currency = price.currency ? `${price.currency} ` : '';
  return `Price: ${currency}${price.amount}`;
}

function setStatus(message) {
  statusEl.textContent = message;
}

function clearResults() {
  resultsList.innerHTML = '';
}

function parseDuckDuckGoResults(htmlText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlText, 'text/html');
  const results = [];
  const linkNodes = doc.querySelectorAll('a.result__a, a.result-link');
  linkNodes.forEach((link) => {
    if (!link.href) {
      return;
    }
    const container = link.closest('.result') || link.closest('tr') || link.parentElement;
    const snippetNode =
      container?.querySelector('.result__snippet') ||
      container?.querySelector('.result-snippet') ||
      container?.querySelector('.snippet') ||
      container?.nextElementSibling?.querySelector('.result-snippet');
    results.push({
      title: link.textContent?.trim() ?? 'Result',
      url: link.href,
      snippet: snippetNode?.textContent?.trim() ?? ''
    });
  });
  return results.slice(0, 6);
}

function parseSearchResults(htmlText) {
  return parseDuckDuckGoResults(htmlText);
}

function isBetterDeal(snippet, currentPrice) {
  if (!currentPrice) {
    return false;
  }
  const match = snippet.match(PRICE_REGEX);
  if (!match) {
    return false;
  }
  const value = Number(match[2].replace(/,/g, ''));
  const currentValue = Number(currentPrice.amount);
  if (Number.isNaN(value) || Number.isNaN(currentValue)) {
    return false;
  }
  return value < currentValue;
}

function buildSearchUrl(query) {
  return `https://duckduckgo.com/lite/?q=${encodeURIComponent(query)}`;
}

async function fetchDeals(query) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { type: 'BETTERDEAL_SEARCH', query },
      (response) => {
        if (!response?.ok) {
          reject(new Error(response?.error || 'Search failed'));
          return;
        }
        resolve(parseSearchResults(response.html));
      }
    );
  });
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function requestProductDetails(tabId) {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(
      tabId,
      { type: 'BETTERDEAL_EXTRACT' },
      (response) => resolve(response)
    );
  });
}

function renderResults(results, currentPrice) {
  clearResults();
  if (!results.length) {
    const empty = document.createElement('li');
    empty.textContent = 'No results found. Try another page or product title.';
    resultsList.appendChild(empty);
    return;
  }

  results.forEach((result) => {
    const item = document.createElement('li');
    item.className = 'result';

    if (isBetterDeal(result.snippet, currentPrice)) {
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = 'Better';
      item.appendChild(badge);
    }

    const link = document.createElement('a');
    link.href = result.url;
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.textContent = result.title;

    const snippet = document.createElement('p');
    snippet.textContent = result.snippet || 'No snippet available.';

    item.appendChild(link);
    item.appendChild(snippet);
    resultsList.appendChild(item);
  });
}

function renderFallbackLink(query) {
  clearResults();
  const item = document.createElement('li');
  item.className = 'result';
  const link = document.createElement('a');
  link.href = buildSearchUrl(query);
  link.target = '_blank';
  link.rel = 'noreferrer';
  link.textContent = 'Open search results in a new tab';
  item.appendChild(link);
  resultsList.appendChild(item);
}

scanButton.addEventListener('click', async () => {
  scanButton.disabled = true;
  setStatus('Scanning current page...');

  const tab = await getActiveTab();
  if (!tab?.id) {
    setStatus('Unable to find an active tab.');
    scanButton.disabled = false;
    return;
  }

  const product = await requestProductDetails(tab.id);
  if (!product?.title) {
    setStatus('Unable to extract product details from this page.');
    scanButton.disabled = false;
    return;
  }

  titleEl.textContent = product.title;
  priceEl.textContent = formatPrice(product.price);

  const query = product.price
    ? `${product.title} ${product.price.amount}`
    : product.title;

  setStatus('Searching for better deals...');

  try {
    const results = await fetchDeals(query);
    renderResults(results, product.price);
    setStatus('Results updated from search provider.');
  } catch (error) {
    renderFallbackLink(query);
    setStatus(
      'Search blocked. Disable ad blockers for DuckDuckGo or open the link below.'
    );
  } finally {
    scanButton.disabled = false;
  }
});
