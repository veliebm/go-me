// Per-item persistence for shortlinks, shared by the service worker and the
// popup. Each link is its own chrome.storage.sync item ("link:docs" -> url),
// so the 8 KB per-item quota bounds one URL instead of the whole collection
// (~500 links fit in sync's 512-item / 100 KB budget), and Chrome sync merges
// links from different machines independently instead of last-table-wins.

const PREFIX = "link:";

// Pure: raw storage items -> links table. Non-link items are ignored so
// future settings keys can share the storage area.
// {"link:docs": url, "settings": {...}} -> {docs: url}
export function linksFromItems(items) {
  const links = {};
  for (const [key, value] of Object.entries(items)) {
    if (key.startsWith(PREFIX)) links[key.slice(PREFIX.length)] = value;
  }
  return links;
}

export async function getLinks() {
  return linksFromItems(await chrome.storage.sync.get(null));
}

export async function setLink(key, url) {
  await chrome.storage.sync.set({ [PREFIX + key]: url });
}

export async function deleteLink(key) {
  await chrome.storage.sync.remove(PREFIX + key);
}
