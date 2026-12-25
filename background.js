const GOOGLE = "accounts.google.com";
const clean = (host) => host.replace(/^www\./, "");

function parse(url) {
  try { return new URL(url); } catch { return null; }
}

// Returns the OAuth target if this Google URL belongs to a third-party sign-in.
function oauthInfo(u, depth = 0) {
  const p = u.searchParams;
  const target = p.get("redirect_uri") || p.get("origin");
  if (target || p.get("client_id")) {
    // Popup flows use storagerelay://https/example.com?...
    const relay = target && target.match(/^storagerelay:\/\/https?\/([^?/]+)/);
    const host = relay ? relay[1] : parse(target)?.hostname;
    return { fallback: host ? clean(host) : null };
  }
  const next = parse(p.get("continue"));
  return next && depth < 2 ? oauthInfo(next, depth + 1) : null;
}

const get = async (key) => (await chrome.storage.session.get(key))[key];

// Events are queued so that two quick navigations cannot overwrite each other.
let queue = Promise.resolve();
const enqueue = (job) => (queue = queue.then(job).catch(console.error));

async function onNavigate({ tabId, frameId, url }, committed) {
  if (frameId !== 0) return;
  const u = parse(url);
  if (!u || !/^https?:$/.test(u.protocol)) return;

  if (u.hostname === GOOGLE) {
    const info = oauthInfo(u);
    if (!info || (await get(`flow:${tabId}`))) return;
    // Prefer the page you actually came from over the redirect_uri,
    // which is often an auth provider (Firebase, Supabase, Clerk...).
    const site = (await get(`site:${tabId}`)) || info.fallback;
    if (site) await chrome.storage.session.set({ [`flow:${tabId}`]: site });
  } else if (committed) {
    await chrome.storage.session.set({ [`site:${tabId}`]: clean(u.hostname) });
    await chrome.storage.session.remove(`flow:${tabId}`);
  }
}

chrome.webNavigation.onBeforeNavigate.addListener((d) => enqueue(() => onNavigate(d, false)));
chrome.webNavigation.onCommitted.addListener((d) => enqueue(() => onNavigate(d, true)));

// A login popup inherits the site of the tab that opened it.
chrome.webNavigation.onCreatedNavigationTarget.addListener(({ sourceTabId, tabId }) =>
  enqueue(async () => {
    const site = await get(`site:${sourceTabId}`);
    if (site) await chrome.storage.session.set({ [`site:${tabId}`]: site });
  })
);

chrome.tabs.onRemoved.addListener((tabId) =>
  enqueue(() => chrome.storage.session.remove([`site:${tabId}`, `flow:${tabId}`]))
);

async function records() {
  return (await chrome.storage.local.get("records")).records || {};
}

// Matches the exact host, or a parent/sub domain (app.example.com <-> example.com).
async function accountsFor(host) {
  const all = await records();
  const h = clean(host);
  const key = all[h]
    ? h
    : Object.keys(all).find((k) => h.endsWith("." + k) || k.endsWith("." + h));
  if (!key) return [];
  return Object.entries(all[key])
    .map(([email, v]) => ({ email, ...v }))
    .sort((a, b) => b.last - a.last);
}

async function save(site, email) {
  const all = await records();
  all[site] ||= {};
  all[site][email] = { last: Date.now() };
  await chrome.storage.local.set({ records: all });
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  enqueue(async () => {
    if (msg.type === "picked") {
      const site = await get(`flow:${sender.tab.id}`);
      if (site) await save(site, msg.email.toLowerCase());
      reply({ site });
    } else if (msg.type === "forTab") {
      const site = await get(`flow:${sender.tab.id}`);
      reply({ accounts: site ? await accountsFor(site) : [] });
    } else if (msg.type === "lookup") {
      reply({ accounts: await accountsFor(msg.host) });
    }
  });
  return true; // reply is sent asynchronously
});
