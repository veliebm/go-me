import path from "node:path";
import { fileURLToPath } from "node:url";
import { test as base, chromium } from "@playwright/test";

// The extension lives at the repo root, two levels up from this file.
const extensionPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

export const test = base.extend({
  // A fresh browser profile with the unpacked extension loaded.
  // channel "chromium" is required for extensions to work headless.
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext("", {
      channel: "chromium",
      args: [
        `--disable-extensions-except=${extensionPath}`,
        `--load-extension=${extensionPath}`,
      ],
    });
    await use(context);
    await context.close();
  },

  serviceWorker: async ({ context }, use) => {
    let [worker] = context.serviceWorkers();
    if (!worker) worker = await context.waitForEvent("serviceworker");
    await use(worker);
  },

  extensionId: async ({ serviceWorker }, use) => {
    await use(new URL(serviceWorker.url()).host);
  },
});

export const expect = test.expect;

export async function seedLinks(serviceWorker, links) {
  const items = Object.fromEntries(
    Object.entries(links).map(([key, url]) => ["link:" + key, url]),
  );
  await serviceWorker.evaluate(
    (items) => chrome.storage.sync.set(items),
    items,
  );
}
