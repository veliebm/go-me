const keyInput = document.getElementById("key-input");
const urlInput = document.getElementById("url-input");
const form = document.getElementById("add-form");
const errorEl = document.getElementById("error");
const listEl = document.getElementById("list");
const emptyEl = document.getElementById("empty");

function normalizeKey(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
}

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = !msg;
}

async function getLinks() {
  const { links = {} } = await chrome.storage.sync.get("links");
  return links;
}

async function render() {
  const links = await getLinks();
  const keys = Object.keys(links).sort();

  listEl.textContent = "";
  emptyEl.hidden = keys.length > 0;

  for (const key of keys) {
    const li = document.createElement("li");

    const a = document.createElement("a");
    a.className = "link-key";
    a.textContent = key;
    a.href = links[key];
    a.title = links[key];
    a.addEventListener("click", (e) => {
      e.preventDefault();
      chrome.tabs.create({ url: links[key] });
    });

    const urlSpan = document.createElement("span");
    urlSpan.className = "link-url";
    urlSpan.textContent = links[key];
    urlSpan.title = links[key];

    const del = document.createElement("button");
    del.className = "delete-btn";
    del.textContent = "✕";
    del.title = `Delete ${key}`;
    del.addEventListener("click", async () => {
      const current = await getLinks();
      delete current[key];
      await chrome.storage.sync.set({ links: current });
      render();
    });

    li.append(a, urlSpan, del);
    listEl.append(li);
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  showError("");

  const key = normalizeKey(keyInput.value);
  if (!key || !/^[\w.-]+(\/[\w.-]+)*$/.test(key)) {
    showError(
      "Shortlink can use letters, numbers, - _ . and / (e.g. todos, go/drive).",
    );
    return;
  }

  let url = urlInput.value.trim();
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;
  try {
    new URL(url);
  } catch {
    showError("That doesn't look like a valid URL.");
    return;
  }

  const links = await getLinks();
  links[key] = url;
  await chrome.storage.sync.set({ links });

  keyInput.value = "";
  await prefillCurrentTab();
  keyInput.focus();
  render();
});

// Prefill the URL field with the current tab so saving the page you're on is one step.
async function prefillCurrentTab() {
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (tab?.url && /^https?:\/\//.test(tab.url)) {
      urlInput.value = tab.url;
    } else {
      urlInput.value = "";
    }
  } catch {
    urlInput.value = "";
  }
}

prefillCurrentTab();
render();
