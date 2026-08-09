import { test } from "node:test";
import assert from "node:assert/strict";

// Importing storage.js in Node is safe: `chrome` is only touched inside the
// async functions, which the e2e tests cover in a real browser.
import { linksFromItems } from "../../storage.js";

test("linksFromItems strips the prefix and ignores non-link items", () => {
  assert.deepEqual(
    linksFromItems({
      "link:docs": "https://docs.example.com",
      "link:go/drive": "https://drive.example.com",
      settings: { theme: "dark" },
    }),
    {
      docs: "https://docs.example.com",
      "go/drive": "https://drive.example.com",
    },
  );
});

test("linksFromItems of an empty storage area is an empty table", () => {
  assert.deepEqual(linksFromItems({}), {});
});
