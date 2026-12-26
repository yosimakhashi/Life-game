// PSC Meter. State lives in localStorage "pscMeter.v1".
// A topic is todo -> active (deadline running) -> done, or failed when the deadline passes.
const KEY = "pscMeter.v1", MIN = 6e4, HOUR = 36e5, DAY = 864e5;
const SESSION_CAP = 3 * HOUR; // a forgotten timer stops itself here
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

// ---------- State ----------
let S;
const newTopic = (id, name, hrs) => ({ id, name, hrs: hrs || subjectOf(name).hrs, status: "todo", spent: 0, start: 0, due: 0, fails: 0, seen: true, doneAt: 0 });
const fresh = () => ({ pace: 2, focus: 0, timer: null, next: START_TOPICS.length + 1, topics: START_TOPICS.map((n, i) => newTopic(i + 1, n)) });

// Rebuild from stored or imported data, keeping only fields and values we understand.
function clean(o) {
  if (!o || !Array.isArray(o.topics)) return null;
  const num = (v, d, a, b) => { const n = Number(v); return Number.isFinite(n) ? clamp(n, a, b) : d; };
  const st = { pace: num(o.pace, 2, .5, 8), focus: num(o.focus, 0, 0, 1e9), timer: null, next: 1, topics: [] };
  const ids = new Set();
  for (const t of o.topics) {
    if (!t || typeof t.name !== "string" || !t.name.trim()) continue;
    const id = Math.floor(num(t.id, 0, 0, 1e9));
    if (!id || ids.has(id)) continue;
    ids.add(id);
    const x = newTopic(id, t.name.trim().slice(0, 120), num(t.hrs, 5, .5, 200));
    if (["todo", "active", "failed", "done"].includes(t.status)) x.status = t.status;
    for (const k of ["spent", "start", "due", "doneAt"]) x[k] = num(t[k], 0, 0, 8e15);
    x.fails = num(t.fails, 0, 0, 999);
    x.seen = t.seen !== false;
    if (x.status === "active" && !(x.due > x.start && x.start > 0)) x.status = "todo";
    st.topics.push(x);
  }
  st.next = Math.max(0, ...ids) + 1;
  if (o.timer) {
    const t = st.topics.find(t => t.id === o.timer.id && t.status === "active"), at = num(o.timer.at, 0, 0, 8e15);
    if (t && at) st.timer = { id: t.id, at };
  }
  return st;
}
function load() {
  try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch { S = null; }
  S = S || fresh();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast("Couldn't save. This browser is blocking storage."); }
}
const topic = id => S.topics.find(t => t.id === id);
const by = st => S.topics.filter(t => t.status === st);
const running = () => by("active").sort((a, b) => a.due - b.due);
const focus = () => { const a = topic(S.focus); return a && a.status === "active" ? a : running()[0]; };

// ---------- Time and estimates ----------
const sessionMs = t => S.timer && S.timer.id === t.id ? clamp(Math.min(Date.now(), t.due) - S.timer.at, 0, SESSION_CAP) : 0;
const studied = t => t.spent + sessionMs(t);
// A failed topic always needs a real second pass, even if the hours were logged.
const hoursLeft = t => Math.max(t.hrs - studied(t) / HOUR, t.status === "failed" ? t.hrs * .3 : 0);
// Days at your pace, plus one spare day for every five, rounded up to the next hour.
function estimate(hrs) {
  const days = Math.max(1, Math.ceil(hrs / S.pace));
  return Math.ceil((Date.now() + (days + Math.floor(days / 5)) * DAY) / HOUR) * HOUR;
}
const hrs = h => { const m = Math.round(h * 60); return m < 60 ? m + " min" : (m % 60 ? Math.floor(m / 60) + " h " + (m % 60) + " min" : m / 60 + " h"); };
const span = ms => { const h = Math.floor(ms / HOUR), d = Math.floor(h / 24); return d ? d + (d === 1 ? " day" : " days") + (h % 24 ? " " + (h % 24) + " h" : "") : h ? h + " h " + Math.floor(ms % HOUR / MIN) + " min" : Math.max(1, Math.ceil(ms / MIN)) + " min"; };
const when = ts => new Date(ts).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const day = ts => new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const p2 = n => String(n).padStart(2, "0");
const toInput = ts => { const d = new Date(ts); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`; };

// ---------- Actions ----------
function stopTimer() {
  if (!S.timer) return;
  const t = topic(S.timer.id);
  if (t) t.spent += sessionMs(t);
  S.timer = null;
}
function begin(t, due) {
  Object.assign(t, { status: "active", start: Date.now(), due, seen: true });
  S.focus = t.id;
}
function finish(t) {
  if (S.timer && S.timer.id === t.id) stopTimer();
  Object.assign(t, { status: "done", doneAt: Date.now() });
  save(); render();
  SFX.unlock();
  const nxt = by("todo")[0];
  showEnd(true, [t], nxt);
}
// Moves every overdue mission to failed. Runs each second and when the page opens.
function checkDeadlines() {
  const now = Date.now(), late = running().filter(t => now >= t.due);
  let changed = false;
  if (S.timer && now - S.timer.at >= SESSION_CAP) { stopTimer(); changed = true; toast("Timer stopped at 3 hours. Take a break."); }
  for (const t of late) {
    if (S.timer && S.timer.id === t.id) stopTimer();
    Object.assign(t, { status: "failed", fails: t.fails + 1, seen: false });
    changed = true;
  }
  if (changed) { save(); render(); }
  const unseen = by("failed").filter(t => !t.seen);
  if (unseen.length && $("end").hidden) { closeSheet(); SFX.down(); showEnd(false, unseen); }
}

// ---------- Full-screen results ----------
function showEnd(win, list, nxt) {
  $("end").classList.toggle("win", win);
  $("endT").textContent = win ? "MISSION COMPLETE" : "MISSION FAILED";
  $("endV").textContent = win ? "They were wrong about you." : "They were true about you.";
  $("endL").innerHTML = list.map(t => `<li>${esc(t.name)}<small>${win
    ? `Finished with ${span(Math.max(0, t.due - t.doneAt))} to spare`
    : `Studied ${hrs(t.spent / HOUR)} of ${hrs(t.hrs)}. Deadline was ${when(t.due)}`}</small></li>`).join("");
  $("endB").innerHTML = win
    ? `${nxt ? `<button class="go" data-end="${nxt.id}">Next: ${esc(nxt.name)}</button>` : ""}<button class="quiet" data-end="0">Close</button>`
    : `<button class="go" data-end="${list[0].id}">Prove them wrong: try again</button><button class="quiet" data-end="0">Close</button>`;
  $("end").hidden = false;
  $("endB").querySelector("button").focus({ preventScroll: true });
}
$("endB").onclick = e => {
  const b = e.target.closest("[data-end]");
  if (!b) return;
  by("failed").forEach(t => t.seen = true);
  save();
  $("end").hidden = true;
  const t = topic(+b.dataset.end);
  if (t) openSheet(t);
};

// ---------- Add / edit sheet ----------
let editing = null, hrsTouched, dueTouched, opener;
function openSheet(t) {
  editing = t || null; opener = document.activeElement;
  const live = t && t.status === "active";
  hrsTouched = !!t; dueTouched = !!live;
  $("shT").textContent = !t ? "Add topic" : live ? "Edit mission" : t.status === "failed" ? "Try again" : t.status === "done" ? "Study it again" : "Set your deadline";
  $("fName").value = t ? t.name : "";
  $("fHrs").value = t ? t.hrs : GENERAL.hrs;
  $("fDue").value = toInput(live ? t.due : estimate(t ? needed() : GENERAL.hrs));
  $("fMain").textContent = live ? "Save changes" : "Start the clock";
  $("fSave").textContent = t ? "Save without starting" : "Add to list for later";
  $("fSave").hidden = live;
  $("fMore").hidden = !t;
  $("fTop").hidden = !t || t.status !== "todo";
  $("fErr").hidden = true;
  $("sheet").hidden = false;
  sheetHint();
  (t ? $("fDue") : $("fName")).focus({ preventScroll: true });
}
function closeSheet() { if (!$("sheet").hidden) { $("sheet").hidden = true; if (opener && opener.isConnected) opener.focus({ preventScroll: true }); } }
// Hours still needed for what's in the form.
function needed() {
  const h = clamp(Number($("fHrs").value) || .5, .5, 200);
  return editing && editing.status !== "done" ? Math.max(.5, hoursLeft({ ...editing, hrs: h })) : h;
}
function sheetHint() {
  const n = needed();
  if (!dueTouched) $("fDue").value = toInput(estimate(n));
  $("fHint").textContent = `${hrs(n)} to go at ${hrs(S.pace)} a day: ${when(estimate(n))} would be fair. ${dueTouched ? "You've set your own deadline." : "Change it if you want."}`;
}
$("fName").oninput = () => { if (!hrsTouched) $("fHrs").value = subjectOf($("fName").value).hrs; sheetHint(); };
$("fHrs").oninput = () => { hrsTouched = true; sheetHint(); };
$("fDue").oninput = () => { dueTouched = true; sheetHint(); };
function submit(start) {
  const bad = (m, el) => { $("fErr").textContent = m; $("fErr").hidden = false; el.focus(); };
  const name = $("fName").value.trim(), h = Number($("fHrs").value), due = new Date($("fDue").value).getTime();
  if (!name) return bad("Give the topic a name.", $("fName"));
  if (!(h >= .5 && h <= 200)) return bad("Hours must be between 0.5 and 200.", $("fHrs"));
  const live = editing && editing.status === "active";
  if ((start || live) && !(due > Date.now())) return bad("Pick a deadline that's still ahead.", $("fDue"));
  // Checked last so nothing is lost if the mission ran out while the sheet was open.
  let t = editing;
  if (!t) { t = newTopic(S.next++, name, h); S.topics.push(t); }
  t.name = name; t.hrs = h;
  if (live) t.due = due;
  else if (start) { if (t.status === "done") t.spent = 0; begin(t, due); }
  save(); closeSheet(); render();
  if (start && !live) { SFX.achieve(); scrollTo({ top: 0, behavior: "smooth" }); }
  toast(live ? "Saved" : start ? "The clock is running" : editing ? "Saved" : "Added to your list");
}
$("form").onsubmit = e => { e.preventDefault(); submit(true); };
$("fSave").onclick = () => submit(false);
$("fTop").onclick = () => { const t = editing; S.topics = [t, ...S.topics.filter(x => x !== t)]; save(); closeSheet(); render(); toast("Moved to the top"); };
$("fDel").onclick = () => {
  if (!confirm(`Delete "${editing.name}"?`)) return;
  if (S.timer && S.timer.id === editing.id) S.timer = null;
  S.topics = S.topics.filter(t => t !== editing);
  save(); closeSheet(); render();
};
$("sheet").onclick = e => { if (e.target === $("sheet") || e.target.closest("[data-close]")) closeSheet(); };
document.addEventListener("keydown", e => {
  const box = !$("end").hidden ? $("end") : !$("sheet").hidden ? $("sheet") : null;
  if (!box) return;
  if (e.key === "Escape") return box.id === "end" ? $("endB").lastElementChild.click() : closeSheet();
  if (e.key !== "Tab") return;
  const f = [...box.querySelectorAll("button,input")].filter(x => x.offsetParent), a = document.activeElement;
  if (e.shiftKey ? a === f[0] : a === f[f.length - 1]) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
});

// ---------- Drawing ----------
// One bunting flag per topic, strung across the sky.
function drawFlags() {
  const n = S.topics.length, rows = n > 22 ? 2 : 1, cols = Math.ceil(n / rows) || 1, gx = 400 / cols, w = Math.min(17, gx * .8);
  const sag = x => 56 + 16 * (1 - ((x - 200) / 200) ** 2);
  $("flags").innerHTML = Array.from({ length: rows }, (_, r) => `<path d="M0 ${56 + r * 18}Q200 ${88 + r * 18} 400 ${56 + r * 18}" fill="none" stroke="#fff" stroke-width="1.5"/>`).join("") +
    S.topics.map((t, i) => {
      const x = gx * (i % cols + .5), y = sag(x) + 18 * Math.floor(i / cols);
      return `<path class="flag ${t.status}" d="M${x - w / 2} ${y}h${w}l${-w / 2} ${w * .95}Z"/>`;
    }).join("");
}
// Sun height shows time left (1 = high, 0 = set); boat position shows study done.
function drawRace(time, study) {
  $("sun").setAttribute("transform", `translate(318 ${262 - 126 * time})`);
  $("glint").setAttribute("transform", "translate(318 0)");
  $("boat").style.transform = `translate(${16 + 176 * clamp(study, 0, 1)}px, 284px)`;
}

function render() {
  const left = S.topics.filter(t => t.status !== "done"), won = by("done"), t = focus();
  $("summary").textContent = left.length ? `${won.length} of ${S.topics.length} topics finished, ${left.length} left` : S.topics.length ? "Every topic finished. Now do mock tests." : "Add your first topic to begin.";
  drawFlags();

  // Mission card
  const next = by("failed")[0] || by("todo")[0];
  if (t) {
    const on = S.timer && S.timer.id === t.id;
    $("mission").innerHTML = `<span class="state" id="mState"></span><h2>${esc(t.name)}</h2><div class="hint">Finish by ${when(t.due)}</div>
      <div class="meter"><div><span>Time used</span><span id="mTime"></span></div><div class="track time"><i id="mTimeB"></i></div></div>
      <div class="meter"><div><span>Study done</span><span id="mStudy"></span></div><div class="track"><i id="mStudyB"></i></div></div>
      <p class="verdict" id="mVerdict"></p>
      <div class="acts"><button class="primary wide" data-act="timer">${on ? "Pause studying" : "Start studying"}</button>
      <button data-act="plus">+ 30 min studied</button><button data-act="edit">Change name or deadline</button>
      <button class="wide" data-act="done">I finished this topic</button></div>`;
  } else if (next) {
    $("mission").innerHTML = `<span class="state">${next.status === "failed" ? "You failed this one" : "Up next"}</span><h2>${esc(next.name)}</h2>
      <p>Needs about ${hrs(hoursLeft(next))}. Start now and ${when(estimate(hoursLeft(next)))} is a fair deadline.</p>
      <div class="acts"><button class="primary wide" data-act="open">Set deadline and start</button></div>`;
  } else {
    $("mission").innerHTML = `<h2>Nothing left on the list</h2><p>Add a topic, or sit a full mock test.</p><div class="acts"><button class="primary wide" data-act="add">+ Add topic</button></div>`;
  }

  // Tips
  const tt = t || next;
  $("tips").hidden = !tt;
  if (tt) {
    const h = hoursLeft(tt) || tt.hrs * .3;
    $("tips").innerHTML = `<h2>How to study it</h2>
      <div class="split"><div><b>${hrs(h * .5)}</b>learn it</div><div><b>${hrs(h * .3)}</b>questions</div><div><b>${hrs(h * .2)}</b>revise</div></div>
      <ul>${subjectOf(tt.name).tips.map(x => `<li>${x}</li>`).join("")}</ul>`;
  }

  // Lists. Queue dates assume you work through the list in order at your pace.
  let sum = 0;
  const row = (x, n, note, btn) => `<li class="${x.status}"><span class="n">${n}</span><button class="name" data-edit="${x.id}"><span class="t">${esc(x.name)}</span><small>${note}</small></button>${btn}</li>`;
  const act = running(), bad = by("failed"), todo = by("todo");
  act.forEach(x => sum += hoursLeft(x));
  const group = (title, rows) => rows.length ? `<h3 class="sub">${title}</h3><ul class="topics">${rows.join("")}</ul>` : "";
  $("left").innerHTML =
    group("Running now", act.map(x => row(x, "⏳", `Due ${when(x.due)}`, x === t ? "" : `<button data-focus="${x.id}">Show</button>`))) +
    group("Failed, still owed", bad.map(x => { sum += hoursLeft(x); return row(x, "✕", `Failed ${x.fails === 1 ? "once" : x.fails + " times"}, needs ${hrs(hoursLeft(x))}`, `<button data-edit="${x.id}">Retry</button>`); })) +
    group("Study next", todo.map((x, i) => { sum += hoursLeft(x); return row(x, i + 1, `${hrs(hoursLeft(x))}, done around ${day(Date.now() + Math.ceil(sum / S.pace) * DAY)}`, `<button data-edit="${x.id}">Start</button>`); })) ||
    `<p class="empty">Nothing left to study.</p>`;
  $("forecast").textContent = left.length ? `${hrs(sum)} of study left. At this pace you finish everything around ${day(Date.now() + Math.ceil(sum / S.pace) * DAY)}.` : "";
  $("pace").value = S.pace;
  $("paceV").textContent = hrs(S.pace) + " a day";
  $("doneT").textContent = `Finished topics (${won.length})`;
  $("done").innerHTML = won.sort((a, b) => b.doneAt - a.doneAt).map(x => row(x, "✓", `Finished ${day(x.doneAt)}${x.fails ? `, after ${x.fails} failed ${x.fails === 1 ? "try" : "tries"}` : ""}`, `<button data-edit="${x.id}">Redo</button>`)).join("") || `<li class="empty" style="display:block">Finish a topic and its flag turns gold.</li>`;
  $("mute").textContent = SFX.muted ? "🔇" : "🔊";
  tick();
}

// The parts that change every second.
function tick() {
  const t = focus(), now = Date.now();
  document.body.classList.toggle("studying", !!S.timer);
  if (!t) {
    document.body.classList.remove("warn", "danger");
    drawRace(1, 0);
    $("dCap").textContent = "No mission running"; $("dBig").textContent = "Ready"; $("dSmall").textContent = "Pick a topic below";
    $("sceneT").textContent = "No mission running";
    return;
  }
  const ms = Math.max(0, t.due - now), f = clamp(ms / (t.due - t.start), 0, 1), s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
  document.body.classList.toggle("danger", f <= .2);
  document.body.classList.toggle("warn", f > .2 && f <= .5);
  drawRace(f, studied(t) / HOUR / t.hrs);
  $("dCap").textContent = "Time left";
  $("dBig").textContent = d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m ${p2(s % 60)}s`;
  $("dSmall").textContent = d ? `${p2(m)}m ${p2(s % 60)}s` : h ? `${p2(s % 60)}s` : "Final hour";
  $("sceneT").textContent = `${span(ms)} left for ${t.name}`;
  // Study card
  const done = studied(t) / HOUR, need = Math.max(0, t.hrs - done), on = S.timer && S.timer.id === t.id;
  $("mState").textContent = on ? `Studying now: ${span(sessionMs(t))}` : "Your mission";
  $("mTime").textContent = `${Math.floor((1 - f) * 100)}%, ${span(ms)} left`;
  $("mTimeB").style.width = (1 - f) * 100 + "%";
  $("mStudy").textContent = `${hrs(done)} of ${hrs(t.hrs)}`;
  $("mStudyB").style.width = Math.min(100, done / t.hrs * 100) + "%";
  const perDay = need / Math.max(ms / DAY, 1);
  $("mVerdict").textContent = !need ? "Hours done. Test yourself: if you can score 4 out of 5, finish it."
    : need * HOUR > ms ? `You still need ${hrs(need)} and there isn't enough time left. Move the deadline or go all in.`
    : perDay > S.pace * 1.25 ? `Behind. You now need ${hrs(perDay)} a day to make it.`
    : `On track. ${hrs(need)} to go.`;
}

// ---------- Wiring ----------
$("mission").onclick = e => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act, t = focus();
  if (a === "add") return openSheet();
  if (a === "open") return openSheet(by("failed")[0] || by("todo")[0]);
  if (!t) return;
  if (a === "edit") return openSheet(t);
  if (a === "done") { if (confirm("Can you score 4 out of 5 on this topic without notes? Press OK only if it's true.")) finish(t); return; }
  if (a === "plus") { t.spent += 30 * MIN; SFX.coin(); toast("30 minutes added"); }
  if (a === "timer") {
    const on = S.timer && S.timer.id === t.id;
    stopTimer();
    if (!on) { S.timer = { id: t.id, at: Date.now() }; SFX.coin(); }
  }
  save(); render();
};
document.querySelector("main").addEventListener("click", e => {
  const b = e.target.closest("[data-edit],[data-focus]"); if (!b) return;
  if (b.dataset.edit) return openSheet(topic(+b.dataset.edit));
  S.focus = +b.dataset.focus; save(); render(); scrollTo({ top: 0, behavior: "smooth" });
});
$("add").onclick = () => openSheet();
$("pace").oninput = () => { S.pace = +$("pace").value; save(); render(); };
$("mute").onclick = () => { SFX.setMuted(!SFX.muted); render(); };
$("exp").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: "application/json" }));
  a.download = "psc-meter-backup.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$("imp").onclick = () => $("impFile").click();
$("impFile").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  let n; try { n = clean(JSON.parse(await f.text())); } catch { n = null; }
  if (!n) return toast("That file isn't a PSC Meter backup.");
  if (!confirm("Replace everything here with the backup?")) return;
  S = n; save(); render(); checkDeadlines();
};
let toastT;
function toast(m) { $("toast").textContent = m; $("toast").classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => $("toast").classList.remove("show"), 2600); }

// Another tab changed the data: show its version, and drop an edit that may be out of date.
addEventListener("storage", e => { if (e.key === KEY) { closeSheet(); load(); render(); } });
document.addEventListener("visibilitychange", () => { if (!document.hidden) { checkDeadlines(); tick(); } });
load(); render(); checkDeadlines();
setInterval(() => { checkDeadlines(); tick(); }, 1000);
