// Runs on accounts.google.com: captures the chosen account and highlights the usual one.
const send = (email) => {
  if (email && email.includes("@")) chrome.runtime.sendMessage({ type: "picked", email });
};

const typedEmail = () => {
  const v = document.querySelector("#identifierId")?.value.trim();
  if (v) send(v.includes("@") ? v : v + "@gmail.com");
};

// Account chooser click, or "Next" after typing an email.
document.addEventListener("click", (e) => {
  const row = e.target.closest("[data-identifier], [data-email]");
  if (row) send(row.dataset.identifier || row.dataset.email);
  else if (e.target.closest("#identifierNext")) typedEmail();
}, true);

document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const row = e.target.closest("[data-identifier], [data-email]");
  if (row) send(row.dataset.identifier || row.dataset.email);
  else if (e.target.id === "identifierId") typedEmail();
}, true);

chrome.runtime.sendMessage({ type: "forTab" }, (res) => {
  const usual = res?.accounts?.[0]?.email;
  if (!usual) return;
  const mark = () => {
    for (const row of document.querySelectorAll("[data-identifier], [data-email]")) {
      if (row.parentElement?.closest("[data-identifier], [data-email]")) continue; // outline the outer row only
      const email = (row.dataset.identifier || row.dataset.email || "").toLowerCase();
      if (email !== usual || row.dataset.waMarked) continue;
      row.dataset.waMarked = "1";
      row.style.outline = "3px solid #188038";
      row.style.outlineOffset = "-3px";
      row.title = "You used this account on this site last time";
    }
  };
  new MutationObserver(mark).observe(document, { childList: true, subtree: true });
  mark();
});
