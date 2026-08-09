import { test } from "node:test";
import assert from "node:assert/strict";

import { normalizeKey, resolveKey, searchQuery } from "../../lib.js";

test("normalizeKey lowercases and trims whitespace", () => {
  assert.equal(normalizeKey("  Todos  "), "todos");
  assert.equal(normalizeKey("DOCS"), "docs");
});

test("normalizeKey strips trailing slashes", () => {
  assert.equal(normalizeKey("docs/"), "docs");
  assert.equal(normalizeKey("docs///"), "docs");
  assert.equal(normalizeKey("go/drive/"), "go/drive");
});

test("normalizeKey strips a protocol prefix", () => {
  assert.equal(normalizeKey("http://docs/"), "docs");
  assert.equal(normalizeKey("https://go/drive"), "go/drive");
});

test("normalizeKey keeps interior slashes", () => {
  assert.equal(normalizeKey("go/drive"), "go/drive");
  assert.equal(normalizeKey("Go/Drive/"), "go/drive");
});

test("resolveKey finds an exact match", () => {
  const links = { todos: "https://example.com/todos" };
  assert.equal(resolveKey(links, "todos"), "https://example.com/todos");
  assert.equal(resolveKey(links, "Todos/"), "https://example.com/todos");
});

test("resolveKey requires the full key — go/ is not special", () => {
  const links = { "go/drive": "https://drive.google.com" };
  assert.equal(resolveKey(links, "go/drive"), "https://drive.google.com");
  assert.equal(resolveKey(links, "drive"), null);
});

test("resolveKey returns null for unknown keys", () => {
  assert.equal(resolveKey({}, "nope"), null);
  assert.equal(resolveKey({ todos: "https://x.test" }, "todo"), null);
});

test("searchQuery extracts the query on every supported engine", () => {
  const cases = [
    "https://www.google.com/search?q=docs",
    "https://google.com/search?q=docs",
    "https://duckduckgo.com/?q=docs",
    "https://www.bing.com/search?q=docs",
    "https://search.brave.com/search?q=docs",
    "https://www.ecosia.org/search?q=docs",
    "https://kagi.com/search?q=docs",
    "https://search.yahoo.com/search?p=docs",
  ];
  for (const url of cases) {
    assert.equal(searchQuery(new URL(url)), "docs", url);
  }
});

test("searchQuery decodes multi-word queries and ignores extra params", () => {
  assert.equal(
    searchQuery(new URL("https://www.google.com/search?q=docs+api&hl=en")),
    "docs api",
  );
});

test("searchQuery returns null for non-search URLs", () => {
  assert.equal(searchQuery(new URL("https://www.google.com/maps")), null);
  assert.equal(searchQuery(new URL("https://www.google.com/search")), null);
  assert.equal(searchQuery(new URL("https://example.com/search?q=docs")), null);
  assert.equal(
    searchQuery(new URL("https://docs.google.com/search?q=docs")),
    null,
  );
  // Yahoo's query param is "p" — a "q" there is not a search we understand.
  assert.equal(
    searchQuery(new URL("https://search.yahoo.com/search?q=docs")),
    null,
  );
  // DuckDuckGo only matches at the root path.
  assert.equal(
    searchQuery(new URL("https://duckduckgo.com/about?q=docs")),
    null,
  );
});
