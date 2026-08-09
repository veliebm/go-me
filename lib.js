// Pure helpers shared by the service worker, the popup, and the unit tests.

// "Go/Drive/" -> "go/drive", "http://docs/" -> "docs"
export function normalizeKey(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
}

// Search-results URL shapes for the engines the search rescue understands.
// A row matches on exact hostname + exact pathname; `param` is the query
// string key that carries the search text (Yahoo alone uses "p").
const SEARCH_ENGINES = [
  { hosts: ["www.google.com", "google.com"], path: "/search", param: "q" },
  { hosts: ["duckduckgo.com"], path: "/", param: "q" },
  { hosts: ["www.bing.com"], path: "/search", param: "q" },
  { hosts: ["search.brave.com"], path: "/search", param: "q" },
  { hosts: ["www.ecosia.org"], path: "/search", param: "q" },
  { hosts: ["kagi.com"], path: "/search", param: "q" },
  { hosts: ["search.yahoo.com"], path: "/search", param: "p" },
];

// If url (a URL object) is a known engine's search results page, return the
// query text, else null. Used to catch shortlinks the browser turned into
// searches.
export function searchQuery(url) {
  for (const engine of SEARCH_ENGINES) {
    if (engine.hosts.includes(url.hostname) && url.pathname === engine.path) {
      return url.searchParams.get(engine.param);
    }
  }
  return null;
}

// Look up a typed shortlink in the links table.
export function resolveKey(links, text) {
  return links[normalizeKey(text)] ?? null;
}
