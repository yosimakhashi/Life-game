// Shared score for the In His Name pages. The main page owns the game state
// (localStorage "sakuraRise.v2"); sub-pages add or remove points through here.
const PTS_KEY = "sakuraRise.v2";

function readGame() {
  try { return JSON.parse(localStorage.getItem(PTS_KEY)) || {}; } catch { return {}; }
}

// Points earned per day, for the Daily Quota on the home page.
function logEarned(g, delta) {
  if (!delta) return;
  const d = new Date(), k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const log = g.dayLog = g.dayLog || {};
  log[k] = (log[k] || 0) + delta;
  const days = Object.keys(log).sort();
  while (days.length > 60) delete log[days.shift()];
}

// Add n points (negative to take back). Returns the new total.
// Plays a coin (or a drop when taking back) unless silent is true.
function awardPoints(n, silent) {
  const g = readGame(), before = g.points || 0;
  g.points = Math.max(0, before + n);
  logEarned(g, g.points - before);
  try { localStorage.setItem(PTS_KEY, JSON.stringify(g)); } catch {}
  showPoints();
  if (!silent && typeof SFX !== "undefined") n > 0 ? SFX.coin() : SFX.down();
  return g.points;
}

function showPoints() {
  const el = document.getElementById("myPoints");
  if (el) el.textContent = (readGame().points || 0).toLocaleString() + " pts";
}

let ptsTimer;
function pointsToast(msg) {
  let t = document.getElementById("ptsToast");
  if (!t) {
    t = document.createElement("div");
    t.id = "ptsToast";
    t.className = "toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(ptsTimer);
  ptsTimer = setTimeout(() => t.classList.remove("show"), 2000);
}

window.addEventListener("pageshow", showPoints);
window.addEventListener("storage", e => { if (e.key === PTS_KEY) showPoints(); });
