import { normalizeKey, resolveKey, escapeXml } from "./lib.js";

// Shortlinks are stored in chrome.storage.sync as one object:
//   { "todos": "https://docs.google.com/...", "docs": "https://docs.google.com", "go/drive": "https://drive.google.com" }

async function getLinks() {
  const { links = {} } = await chrome.storage.sync.get("links");
  return links;
}

async function resolve(text) {
  return resolveKey(await getLinks(), text);
}

// --- Address-bar navigation: intercept single-label hosts like http://docs/ or http://go/drive ---

chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0) return;

  let url;
  try {
    url = new URL(details.url);
  } catch {
    return;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return;
  // Real sites have dots in the hostname; shortlinks like "docs" or "go" don't.
  if (url.hostname.includes(".") || url.hostname === "localhost") return;

  const target = await resolve(url.hostname + url.pathname);
  if (target) {
    chrome.tabs.update(details.tabId, { url: target });
  }
});

// --- Omnibox: type "go" + space + shortlink ---

chrome.omnibox.onInputChanged.addListener(async (text, suggest) => {
  const links = await getLinks();
  const needle = normalizeKey(text);
  const suggestions = Object.entries(links)
    .filter(([key]) => key.includes(needle))
    .slice(0, 8)
    .map(([key, url]) => ({
      content: key,
      description: `${escapeXml(key)} — <url>${escapeXml(url)}</url>`,
    }));
  suggest(suggestions);
});

chrome.omnibox.onInputEntered.addListener(async (text, disposition) => {
  const target =
    (await resolve(text)) ??
    "https://www.google.com/search?q=" + encodeURIComponent(text);

  if (disposition === "currentTab") {
    chrome.tabs.update({ url: target });
  } else {
    chrome.tabs.create({
      url: target,
      active: disposition === "newForegroundTab",
    });
  }
});
