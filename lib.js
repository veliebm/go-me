// Pure helpers shared by the service worker, the popup, and the unit tests.

// "Go/Drive/" -> "go/drive", "http://docs/" -> "docs"
export function normalizeKey(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
}

// If url (a URL object) is a Google search results page, return the query
// text, else null. Used to catch shortlinks Chrome turned into searches.
export function googleSearchQuery(url) {
  if (url.hostname !== "www.google.com" && url.hostname !== "google.com") {
    return null;
  }
  if (url.pathname !== "/search") return null;
  return url.searchParams.get("q");
}

// Look up a typed shortlink in the links table.
// "drive" also matches a saved "go/drive" so typing just "drive" works.
export function resolveKey(links, text) {
  const key = normalizeKey(text);
  return links[key] ?? links["go/" + key] ?? null;
}
