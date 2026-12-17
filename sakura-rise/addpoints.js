// Floating "+" button on every Doomsday (Sakura Rise) page for adding or deducting points.
// On the home page it opens the existing Add points panel; on other pages it
// opens a small sheet that writes to the same score and bonus log.
(() => {
  const KEY = "sakuraRise.v2";
  const dk = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

  function init() {
    const fab = document.createElement("button");
    fab.className = "fab";
    fab.setAttribute("aria-label", "Add points");
    fab.innerHTML = "<b>＋</b><small>points</small>";
    if (document.querySelector("nav.tabs")) fab.classList.add("above-nav");
    document.body.appendChild(fab);

    const homeBtn = document.getElementById("bonusOpen");
    if (homeBtn) {
      fab.onclick = () => {
        const panel = document.getElementById("bonusPanel");
        if (panel && !panel.hidden) { panel.scrollIntoView({ behavior: "smooth", block: "center" }); document.getElementById("bReason").focus({ preventScroll: true }); }
        else homeBtn.click();
      };
      return;
    }

    const sheet = document.createElement("div");
    sheet.className = "sheet";
    sheet.hidden = true;
    sheet.innerHTML = `<div class="sheet-in card">
      <div class="sheet-h"><h2>Add points</h2><button class="ghost" data-x aria-label="Close">✕</button></div>
      <input data-reason placeholder="What did you do? e.g. Extra workout" maxlength="120">
      <div class="sheet-chips">${[5, 10, 25, 50, 100].map(n => `<button data-n="${n}" class="${n === 10 ? "on" : ""}">${n}</button>`).join("")}
        <input data-amt type="number" min="1" max="10000" value="10" aria-label="Points"></div>
      <div class="row"><button class="primary" data-add style="flex:1">Add points</button><button data-sub style="flex:1">Deduct</button></div>
      <p class="hint">Deduct is for honesty: a relapse, a broken promise, a wasted day. Undo any entry from the home page.</p>
    </div>`;
    document.body.appendChild(sheet);
    const q = s => sheet.querySelector(s);
    const open = v => { sheet.hidden = !v; if (v) q("[data-reason]").focus(); };
    fab.onclick = () => open(sheet.hidden);
    sheet.addEventListener("click", e => {
      if (e.target === sheet || e.target.closest("[data-x]")) return open(false);
      const chip = e.target.closest("[data-n]");
      if (chip) { sheet.querySelectorAll("[data-n]").forEach(c => c.classList.toggle("on", c === chip)); q("[data-amt]").value = chip.dataset.n; return; }
      const add = e.target.closest("[data-add]"), sub = e.target.closest("[data-sub]");
      if (!add && !sub) return;
      const t = q("[data-reason]").value.trim(), n = Math.round(Number(q("[data-amt]").value));
      if (!t) { q("[data-reason]").focus(); return window.pointsToast && pointsToast("Write what you did first"); }
      if (!(n > 0)) return window.pointsToast && pointsToast("Enter a number of points");
      const p = (add ? 1 : -1) * Math.min(n, 10000);
      awardPoints(p);    // updates the score and plays the sound
      try {              // log it so the home page can show and undo it
        const g = JSON.parse(localStorage.getItem(KEY)) || {};
        (g.bonus = g.bonus || []).push({ d: dk(new Date()), t, p });
        localStorage.setItem(KEY, JSON.stringify(g));
      } catch {}
      pointsToast((p > 0 ? "+" : "") + p + " points · " + t.slice(0, 40));
      q("[data-reason]").value = "";
      open(false);
    });
    q("[data-amt]").oninput = () => sheet.querySelectorAll("[data-n]").forEach(c => c.classList.toggle("on", c.dataset.n === q("[data-amt]").value));
    document.addEventListener("keydown", e => { if (e.key === "Escape") open(false); });
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
})();
