// Pure helpers shared by the service worker, the popup, and the unit tests.

// "Go/Drive/" -> "go/drive", "http://docs/" -> "docs"
export function normalizeKey(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
}

// Look up a typed shortlink in the links table.
// "drive" also matches a saved "go/drive" so typing just "drive" works.
export function resolveKey(links, text) {
  const key = normalizeKey(text);
  return links[key] ?? links["go/" + key] ?? null;
}
