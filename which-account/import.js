// Reads app names from Google's connections page; nothing is saved until you tick and confirm.
function scrapePage() {
  const label = [...document.querySelectorAll("[aria-label]")]
    .map((e) => e.getAttribute("aria-label")).find((t) => /Google Account/i.test(t) && t.includes("@"));
  const email = (label || document.body.innerText).match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0] || "";
  const main = document.querySelector('[role="main"], main') || document.body;
  const names = [...new Set(main.innerText.split("\n").map((s) => s.trim()))]
    .filter((s) => s.length > 1 && s.length <= 40 && !s.includes("@") && s.split(" ").length <= 5);
  return { email: email.toLowerCase(), names };
}

// A guess only: the user can correct it before saving.
function guessSite(name) {
  const n = name.toLowerCase();
  const domain = n.match(/[a-z0-9-]+(\.[a-z0-9-]+)+/)?.[0];
  if (domain) return domain.replace(/^www\./, "");
  const word = n.replace(/[^a-z0-9]/g, "");
  return word ? word + ".com" : "";
}

document.getElementById("import").onclick = async () => {
  const box = document.getElementById("found");
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url?.startsWith("https://myaccount.google.com/")) {
    await chrome.tabs.create({ url: "https://myaccount.google.com/connections" });
    return;
  }
  const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: scrapePage });

  const email = Object.assign(document.createElement("input"), { type: "email", value: result.email, placeholder: "Account on this page" });
  const rows = result.names.map((name) => {
    const row = document.createElement("div");
    row.className = "row";
    const tick = Object.assign(document.createElement("input"), { type: "checkbox" });
    const text = Object.assign(document.createElement("span"), { textContent: name });
    const site = Object.assign(document.createElement("input"), { value: guessSite(name) });
    row.append(tick, text, site);
    return { row, tick, site };
  });
  const save = Object.assign(document.createElement("button"), { textContent: "Save ticked" });
  save.onclick = async () => {
    const who = email.value.trim().toLowerCase();
    if (!who.includes("@")) return email.focus();
    const records = (await chrome.storage.local.get("records")).records || {};
    for (const { tick, site } of rows) {
      const host = site.value.trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, "").split("/")[0];
      if (!tick.checked || !host) continue;
      records[host] ||= {};
      records[host][who] ||= { last: 0 }; // imported entries never outrank real logins
    }
    await chrome.storage.local.set({ records });
    box.replaceChildren("Imported.");
    render();
  };
  box.replaceChildren(email, ...rows.map((r) => r.row), save);
};
