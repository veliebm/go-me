import { test } from "node:test";
import assert from "node:assert/strict";

import { normalizeKey, resolveKey, googleSearchQuery } from "../../lib.js";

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

test("resolveKey falls back to the go/ prefix", () => {
  const links = { "go/drive": "https://drive.google.com" };
  assert.equal(resolveKey(links, "drive"), "https://drive.google.com");
  assert.equal(resolveKey(links, "go/drive"), "https://drive.google.com");
});

test("resolveKey prefers an exact match over the go/ fallback", () => {
  const links = {
    drive: "https://example.com/exact",
    "go/drive": "https://example.com/prefixed",
  };
  assert.equal(resolveKey(links, "drive"), "https://example.com/exact");
});

test("resolveKey returns null for unknown keys", () => {
  assert.equal(resolveKey({}, "nope"), null);
  assert.equal(resolveKey({ todos: "https://x.test" }, "todo"), null);
});

test("googleSearchQuery extracts the query from a search results URL", () => {
  assert.equal(
    googleSearchQuery(new URL("https://www.google.com/search?q=docs")),
    "docs",
  );
  assert.equal(
    googleSearchQuery(new URL("https://www.google.com/search?q=docs+api&hl=en")),
    "docs api",
  );
  assert.equal(
    googleSearchQuery(new URL("https://google.com/search?q=docs")),
    "docs",
  );
});

test("googleSearchQuery returns null for non-search URLs", () => {
  assert.equal(googleSearchQuery(new URL("https://www.google.com/maps")), null);
  assert.equal(googleSearchQuery(new URL("https://www.google.com/search")), null);
  assert.equal(
    googleSearchQuery(new URL("https://example.com/search?q=docs")),
    null,
  );
  assert.equal(
    googleSearchQuery(new URL("https://docs.google.com/search?q=docs")),
    null,
  );
});
