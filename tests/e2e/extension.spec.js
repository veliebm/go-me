import { test, expect, seedLinks } from "./fixtures.js";

// Redirect targets point at the extension's own popup page so the tests
// never touch the network.

// These first tests drive the webNavigation interceptor with direct
// page.goto() calls — the equivalent of a bookmark or link to http://docs/.
// They say nothing about omnibox typing: typed input like "go/drive" goes to
// search, which the onCommitted search rescue handles (see the CDP-driven
// search-rescue test below — page.goto can't produce a "generated" transition).

test("direct navigation to http://docs/ redirects to the saved URL", async ({
  context,
  serviceWorker,
  extensionId,
}) => {
  const target = `chrome-extension://${extensionId}/popup.html`;
  await seedLinks(serviceWorker, { docs: target });

  const page = await context.newPage();
  // The extension's tabs.update aborts this navigation mid-flight, so don't
  // await it — poll for the redirect landing instead.
  page.goto("http://docs/").catch(() => {});
  await expect.poll(() => page.url(), { timeout: 10_000 }).toBe(target);
});

test("direct navigation to http://go/drive resolves the multi-segment key", async ({
  context,
  serviceWorker,
  extensionId,
}) => {
  const target = `chrome-extension://${extensionId}/popup.html`;
  await seedLinks(serviceWorker, { "go/drive": target });

  const page = await context.newPage();
  page.goto("http://go/drive").catch(() => {});
  await expect.poll(() => page.url(), { timeout: 10_000 }).toBe(target);
});

test("dotted hostnames are left alone", async ({
  context,
  serviceWorker,
  extensionId,
}) => {
  const target = `chrome-extension://${extensionId}/popup.html`;
  // "docs.internal" contains a dot, so it must not match the "docs" link.
  await seedLinks(serviceWorker, { docs: target });

  const page = await context.newPage();
  await page.goto("http://docs.internal/").catch(() => {});
  await page.waitForTimeout(750);
  expect(page.url()).not.toBe(target);
});

test("search rescue redirects omnibox-generated searches on every supported engine", async ({
  context,
  serviceWorker,
  extensionId,
}) => {
  // One saved key per engine, each pointing at a distinct fragment so a
  // passing poll proves that engine's URL was parsed, not a leftover redirect.
  const searches = {
    google: "https://www.google.com/search?q=google",
    duckduckgo: "https://duckduckgo.com/?q=duckduckgo",
    bing: "https://www.bing.com/search?q=bing",
    brave: "https://search.brave.com/search?q=brave",
    ecosia: "https://www.ecosia.org/search?q=ecosia",
    kagi: "https://kagi.com/search?q=kagi",
    yahoo: "https://search.yahoo.com/search?p=yahoo",
  };
  const targetFor = (key) =>
    `chrome-extension://${extensionId}/popup.html#${key}`;
  await seedLinks(
    serviceWorker,
    Object.fromEntries(Object.keys(searches).map((k) => [k, targetFor(k)])),
  );

  const page = await context.newPage();
  // Stub every engine so the test never touches the network.
  await page.route(
    (url) => url.protocol === "https:",
    (route) => route.fulfill({ contentType: "text/html", body: "stub" }),
  );

  // No automation API reaches the real omnibox, but CDP's Page.navigate can
  // stamp the navigation with the same "generated" transition type Chrome
  // gives omnibox searches, so the real onCommitted listener fires. Only the
  // omnibox classifier itself (typed "docs" -> engine search) goes untested.
  const cdp = await context.newCDPSession(page);
  for (const [key, searchUrl] of Object.entries(searches)) {
    await cdp.send("Page.navigate", {
      url: searchUrl,
      transitionType: "generated",
    });
    await expect
      .poll(() => page.url(), { timeout: 10_000 })
      .toBe(targetFor(key));
  }
});

test("a collection larger than the old 8 KB single-item ceiling still saves", async ({
  context,
  serviceWorker,
  extensionId,
}) => {
  // Six ~1.9 KB URLs ≈ 11 KB of links — impossible in the single-item shape,
  // comfortable per-item.
  const links = {};
  for (let i = 0; i < 6; i++) {
    links[`big${i}`] = `https://example.com/${"x".repeat(1900)}`;
  }
  await seedLinks(serviceWorker, links);

  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(page.locator("#list li")).toHaveCount(6);

  // Adding one more still works — the old shape would reject any save now.
  await page.fill("#key-input", "extra");
  await page.fill("#url-input", "https://example.com/extra");
  await page.click("button[type=submit]");

  await expect(page.locator("#list li")).toHaveCount(7);
  await expect(page.locator("#error")).toBeHidden();
});

test("popup adds, lists, and deletes a link", async ({
  context,
  serviceWorker,
  extensionId,
}) => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html`);

  // Add: key gets normalized, URL gets https:// prepended.
  await page.fill("#key-input", "Todos/");
  await page.fill("#url-input", "docs.google.com/document/d/abc");
  await page.click("button[type=submit]");

  await expect(page.locator("#list li")).toHaveCount(1);
  await expect(page.locator(".link-key")).toHaveText("todos");

  const items = await serviceWorker.evaluate(() =>
    chrome.storage.sync.get("link:todos"),
  );
  expect(items["link:todos"]).toBe("https://docs.google.com/document/d/abc");

  // Delete
  await page.click(".delete-btn");
  await expect(page.locator("#list li")).toHaveCount(0);
  await expect(page.locator("#empty")).toBeVisible();
});

test("popup rejects an invalid shortlink", async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html`);

  await page.fill("#key-input", "bad key!");
  await page.fill("#url-input", "https://example.com");
  await page.click("button[type=submit]");

  await expect(page.locator("#error")).toBeVisible();
  await expect(page.locator("#list li")).toHaveCount(0);

  // Dotted keys are rejected too — they'd parse as real hostnames when
  // typed, so they could never be resolved.
  await page.fill("#key-input", "my.docs");
  await page.click("button[type=submit]");

  await expect(page.locator("#error")).toBeVisible();
  await expect(page.locator("#list li")).toHaveCount(0);
});

test("popup rejects a dotless target URL but accepts localhost", async ({
  context,
  extensionId,
}) => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html`);

  // "wiki" gets https:// prepended, making a dotless host that the
  // navigation interceptor would treat as a shortlink — a loop risk.
  await page.fill("#key-input", "docs");
  await page.fill("#url-input", "wiki");
  await page.click("button[type=submit]");

  await expect(page.locator("#error")).toBeVisible();
  await expect(page.locator("#list li")).toHaveCount(0);

  await page.fill("#url-input", "http://localhost:3000/dashboard");
  await page.click("button[type=submit]");

  await expect(page.locator("#list li")).toHaveCount(1);
  await expect(page.locator("#error")).toBeHidden();
});

test("popup surfaces a storage error instead of failing silently", async ({
  context,
  extensionId,
}) => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html`);

  // A single link bigger than the 8 KB per-item sync quota makes set() reject.
  await page.fill("#key-input", "big");
  await page.fill("#url-input", "https://example.com/" + "x".repeat(9000));
  await page.click("button[type=submit]");

  await expect(page.locator("#error")).toBeVisible();
  await expect(page.locator("#error")).toContainText("Couldn't save");
  await expect(page.locator("#list li")).toHaveCount(0);
});
