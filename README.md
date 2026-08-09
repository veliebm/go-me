# Go Me!

Personal go-links for Chrome. Save a short name for any URL, then type the
short name in the address bar to jump straight there:

- `docs` → your saved docs link
- `go/drive` → multi-segment keys work too
- `drive` → also matches a saved `go/drive` (the `go/` prefix is optional
  when typing)

No server, no account. Links live in `chrome.storage.sync`, so they follow
your Chrome profile across machines.

## Install

This extension isn't on the Web Store; load it unpacked:

1. Clone this repo.
2. Open `chrome://extensions`, enable **Developer mode** (top right).
3. Click **Load unpacked** and select the repo folder.

## Usage

Click the toolbar icon to open the popup: add a shortlink (the URL field is
prefilled with the current tab), click a saved link to open it, or delete
one with ✕.

Then navigate by typing the key in the address bar. Both forms work:

- `docs/` — the trailing slash makes Chrome treat it as a URL, which the
  extension intercepts before it resolves.
- `docs` — Chrome turns a bare word into a Google search; the extension
  watches for address-bar searches whose query exactly matches a saved key
  and redirects them. (This rescue only works with Google as the default
  search engine, and only for exact matches — `docs api` stays a search.)

## Development

```
npm install
npm test            # unit + e2e
npm run test:unit   # node:test, covers lib.js
npm run test:e2e    # Playwright, drives real Chromium with the extension loaded
```

The e2e tests launch a throwaway Chromium profile with the unpacked
extension and exercise redirects and the popup end to end; see
`tests/e2e/fixtures.js`.

## License

[MIT](LICENSE)
