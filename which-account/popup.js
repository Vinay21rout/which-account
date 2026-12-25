const $ = (id) => document.getElementById(id);
const load = async () => (await chrome.storage.local.get("records")).records || {};
const store = (records) => chrome.storage.local.set({ records });

async function render() {
  const q = $("search").value.toLowerCase();
  const records = await load();
  const items = [];
  for (const [site, accounts] of Object.entries(records)) {
    for (const email of Object.keys(accounts)) {
      if (!(site + " " + email).includes(q)) continue;
      const li = document.createElement("li");
      const avatar = document.createElement("div");
      avatar.className = "avatar";
      avatar.textContent = site[0].toUpperCase();
      const hue = [...site].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 0);
      avatar.style.background = `hsl(${hue} 55% 45%)`;
      const info = document.createElement("div");
      info.className = "info";
      const name = document.createElement("b");
      name.textContent = site;
      const who = document.createElement("span");
      who.textContent = email;
      info.append(name, who);
      const del = document.createElement("button");
      del.className = "del";
      del.textContent = "×";
      del.title = "Delete";
      del.setAttribute("aria-label", `Delete ${email} for ${site}`);
      del.onclick = async () => {
        const all = await load();
        delete all[site][email];
        if (!Object.keys(all[site]).length) delete all[site];
        await store(all);
        render();
      };
      li.append(avatar, info, del);
      items.push(li);
    }
  }
  $("list").replaceChildren(...items);
  if (!items.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = q ? "No matches." : "Nothing saved yet. Sign in with Google anywhere.";
    $("list").append(empty);
  }
  const n = Object.keys(records).length;
  $("count").textContent = `${n} site${n === 1 ? "" : "s"} remembered`;
}

$("add").onsubmit = async (e) => {
  e.preventDefault();
  const raw = $("site").value.trim().toLowerCase();
  let site;
  try {
    site = new URL(raw.includes("://") ? raw : "https://" + raw).hostname.replace(/^www\./, "");
  } catch { return; }
  const all = await load();
  all[site] ||= {};
  all[site][$("email").value.trim().toLowerCase()] = { last: Date.now() };
  await store(all);
  e.target.reset();
  render();
};

$("search").oninput = render;
// Prefill the site with the tab you are on.
chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  if (tab?.url?.startsWith("http")) $("site").value = new URL(tab.url).hostname.replace(/^www\./, "");
});
render();
