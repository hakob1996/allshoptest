/* For testing only. Types a list of questions to Zib, one after another, the way a visitor would in the typing bar,
   and waits for each answer before the next. It does nothing unless the address asks for it:

     index.html?zibtest=I need a TV under 200|add the small one|how much is shipping

   The questions are kept for this browser tab, so the talk goes on when Zib opens another page.
   When the last answer is in, the page title starts with "ZIBTEST DONE". Use a new tab for a new talk. */
(() => {
  const KEY = "zibtest";
  const asked = new URLSearchParams(location.search).get("zibtest");
  let state = null;
  try {
    if (asked) sessionStorage.setItem(KEY, JSON.stringify({ lines: asked.split("|").map((s) => s.trim()).filter(Boolean), next: 0, started: false }));
    state = JSON.parse(sessionStorage.getItem(KEY) || "null");
  } catch {}
  if (!state || state.done) return;
  const keep = () => sessionStorage.setItem(KEY, JSON.stringify(state));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const root = () => (document.getElementById("pip-host") || {}).shadowRoot;
  const words = () => ((root() && root().getElementById("bub")) || {}).textContent || "";

  /* an answer is in when his words changed and then stayed the same for a while */
  async function answered(before, least = 6000, quiet = 7000, most = 60000) {
    const began = Date.now();
    let last = words(),
      changedAt = 0;
    while (Date.now() - began < most) {
      await sleep(500);
      const now = words();
      if (now !== last) (last = now), (changedAt = Date.now());
      const changed = changedAt || now !== before;
      if (changed && Date.now() - began > least && Date.now() - (changedAt || began) > quiet) return;
    }
  }
  async function run() {
    for (let i = 0; i < 60 && !(window.Pip && root() && root().getElementById("bar")); i++) await sleep(500);
    if (!window.Pip || !root()) return;
    await sleep(2500);
    if (!state.started) {
      state.started = true;
      keep();
      window.Pip.talk();
      await answered("", 3000, 5000, 30000);
    } else await answered(words(), 8000, 7000, 40000); /* the page changed in the middle of the talk: let him finish */
    while (state.next < state.lines.length) {
      const line = state.lines[state.next++];
      keep();
      const before = words(),
        bar = root().getElementById("bar");
      root().getElementById("msg").value = line;
      bar.dispatchEvent(new Event("submit", { cancelable: true }));
      await answered(before);
      await sleep(4000);
    }
    state.done = true;
    keep();
    document.title = "ZIBTEST DONE " + document.title;
  }
  document.readyState === "complete" ? run() : addEventListener("load", run);
})();
