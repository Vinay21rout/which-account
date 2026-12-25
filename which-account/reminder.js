// Shows a small reminder on sites where you have signed in with Google before.
chrome.runtime.sendMessage({ type: "lookup", host: location.hostname }, (res) => {
  const accounts = res?.accounts;
  if (!accounts?.length) return;
  try {
    if (sessionStorage.getItem("wa-dismissed")) return;
  } catch {}

  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
    <style>
      div { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647;
            background: linear-gradient(135deg, #5b47e0, #21145f); color: #fff; font: 14px/1.4 system-ui, sans-serif;
            padding: 12px 40px 12px 14px; border-radius: 16px; border: 1px solid #ffffff33;
            box-shadow: 0 4px 16px #0006; }
      b { display: block; color: #2ee6a0; }
      small { display: block; color: #cfc9ff; }
      button { position: absolute; top: 6px; right: 8px; background: none;
               border: 0; color: #cfc9ff; font-size: 18px; cursor: pointer; }
    </style>
    <div>Last time you signed in here with<b></b><small></small>
      <button aria-label="Close">×</button></div>`;
  root.querySelector("b").textContent = accounts[0].email;
  const others = accounts.slice(1).map((a) => a.email);
  root.querySelector("small").textContent = others.length ? "Also used: " + others.join(", ") : "";
  root.querySelector("button").onclick = () => {
    host.remove();
    try { sessionStorage.setItem("wa-dismissed", "1"); } catch {}
  };
  document.documentElement.append(host);
});
