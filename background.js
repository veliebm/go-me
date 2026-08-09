import { resolveKey, googleSearchQuery } from "./lib.js";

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

// --- Search rescue: a bare word like "docs" never becomes a navigation ---
// Chrome turns it into a Google search before any extension API can see it.
// So watch committed navigations for address-bar searches ("generated"
// transitions, which onCommitted has and onBeforeNavigate does not) whose
// query exactly matches a saved shortlink, and redirect those.

chrome.webNavigation.onCommitted.addListener(async (details) => {
  if (details.frameId !== 0) return;
  if (details.transitionType !== "generated") return;

  let url;
  try {
    url = new URL(details.url);
  } catch {
    return;
  }

  const query = googleSearchQuery(url);
  if (!query) return;

  const target = await resolve(query);
  if (target) {
    chrome.tabs.update(details.tabId, { url: target });
  }
});
