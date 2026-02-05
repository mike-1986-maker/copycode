const PRICE_SELECTORS = [
  '[itemprop="price"]',
  '[data-test*="price" i]',
  '[data-testid*="price" i]',
  '[data-qa*="price" i]',
  '[data-price]',
  '.price',
  '.product-price',
  '[class*="price" i]'
];

const TITLE_SELECTORS = [
  'h1',
  '[itemprop="name"]',
  '[data-testid*="title" i]',
  '[data-qa*="title" i]',
  '[class*="product-title" i]'
];

const CURRENCY_REGEX = /([$€£]|USD|EUR|GBP)\s?([0-9]+(?:[\.,][0-9]{1,2})?)/i;

function normalizeText(value) {
  return value.replace(/\s+/g, ' ').trim();
}

function extractContent(selector) {
  const el = document.querySelector(selector);
  return el?.getAttribute('content')?.trim() || '';
}

function collectJsonLdNodes(data, nodes) {
  if (!data) {
    return;
  }
  if (Array.isArray(data)) {
    data.forEach((item) => collectJsonLdNodes(item, nodes));
    return;
  }
  if (typeof data === 'object') {
    nodes.push(data);
    if (Array.isArray(data['@graph'])) {
      data['@graph'].forEach((item) => collectJsonLdNodes(item, nodes));
    }
  }
}

function findJsonLdProduct() {
  const scripts = [...document.querySelectorAll('script[type="application/ld+json"]')];
  const nodes = [];
  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script.textContent);
      collectJsonLdNodes(parsed, nodes);
    } catch {
      continue;
    }
  }
  return nodes.find((node) => node['@type'] === 'Product') || null;
}

function parsePriceText(text, fallbackCurrency = '') {
  const match = text.match(CURRENCY_REGEX);
  if (!match) {
    return null;
  }
  return {
    currency: match[1].toUpperCase(),
    amount: match[2].replace(/,/g, '')
  };
}

function findTitle() {
  const product = findJsonLdProduct();
  if (product?.name) {
    return normalizeText(product.name);
  }

  const metaTitle =
    extractContent('meta[property="og:title"]') ||
    extractContent('meta[name="twitter:title"]');
  if (metaTitle) {
    return normalizeText(metaTitle);
  }

  for (const selector of TITLE_SELECTORS) {
    const node = document.querySelector(selector);
    if (node?.textContent) {
      return normalizeText(node.textContent);
    }
  }

  return document.title ? normalizeText(document.title) : '';
}

function findPrice() {
  const product = findJsonLdProduct();
  const offers = product?.offers;
  const offerPrice = offers?.price || offers?.lowPrice;
  if (offerPrice) {
    return {
      currency: offers?.priceCurrency || '',
      amount: String(offerPrice).replace(/,/g, '')
    };
  }

  const metaAmount =
    extractContent('meta[property="product:price:amount"]') ||
    extractContent('meta[name="product:price:amount"]');
  if (metaAmount) {
    return {
      currency:
        extractContent('meta[property="product:price:currency"]') ||
        extractContent('meta[name="product:price:currency"]'),
      amount: metaAmount.replace(/,/g, '')
    };
  }

  for (const selector of PRICE_SELECTORS) {
    const nodes = Array.from(document.querySelectorAll(selector));
    for (const node of nodes) {
      const text = normalizeText(node.textContent || '');
      const parsed = parsePriceText(text);
      if (parsed) {
        return parsed;
      }
      const attrPrice = node.getAttribute('content') || node.getAttribute('data-price');
      if (attrPrice && !Number.isNaN(Number(attrPrice))) {
        return {
          currency: '',
          amount: attrPrice
        };
      }
    }
  }

  const bodyText = normalizeText(document.body?.innerText || '');
  const parsed = parsePriceText(bodyText);
  return parsed;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'BETTERDEAL_EXTRACT') {
    const title = findTitle();
    const price = findPrice();
    sendResponse({
      title,
      price,
      url: window.location.href
    });
  }
  return true;
});
