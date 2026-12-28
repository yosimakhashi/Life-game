/* Gita Daily: one sloka a day, all 700 verses, search, notes, memorising and japa.
   Views are hash routed: #today #read #chapter-2 #verse-2-47 #find #japa #saved.
   verses.json holds {c, v, s: speaker, d: Devanagari, i: roman, e: English}; daily.js holds the study notes.
   Everything the reader does is kept in localStorage under KEY. */
{
const KEY = 'bhagavad-gita';
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- saved state ----------
const state = { days: [], read: {}, saved: {}, notes: {}, script: 'd', last: '1.1', japa: {}, bead: 0 };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* first visit, or storage blocked */ }
let warned = false;
const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { if (!warned) { warned = true; toast('This browser is not saving your progress'); } }
};

// ---------- dates (always the local day) ----------
const START = Date.UTC(2026, 11, 28) / 864e5;   // the day the list begins with its first sloka
const dateAt = off => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + off); };
const key = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const dailyFor = d => {
    const n = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 - START;
    return DAILY[((n % DAILY.length) + DAILY.length) % DAILY.length];
};
const streak = () => {
    let off = state.days.includes(key(dateAt(0))) ? 0 : -1, n = 0;
    while (state.days.includes(key(dateAt(off)))) { n++; off--; }
    return n;
};

// ---------- verses ----------
let verses = [], byId = {}, counts = {};
const idOf = x => x.c + '.' + x.v;
const linkOf = id => '#verse-' + id.replace('.', '-');
const study = id => DAILY.find(d => d[0] === id);

// Devanagari and Malayalam share one Unicode layout, 0x400 apart.
function malayalam(s) {
    return s.replace(/ॐ/g, 'ഓം').replace(/ँ/g, 'ं')
        .replace(/[\u0901-\u094D]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x400))
        .replace(/മ്(?=\s|$)/g, 'ം')
        .replace(/([നണലര])്(?=\s|$)/g, (m, c) => ({ 'ന': 'ൻ', 'ണ': 'ൺ', 'ല': 'ൽ', 'ര': 'ർ' })[c])
        .replace(/ര്(?=[ക-മല-ഹ])/g, 'ർ');
}
const textOf = (x, script = state.script) => script === 'i' ? x.i : script === 'm' ? malayalam(x.d) : x.d;
const slokaHtml = x => `<p class="sloka ${state.script}" lang="${{ d: 'sa', i: 'sa-Latn', m: 'sa-Mlym' }[state.script]}">${esc(textOf(x))}</p>`;
const scripts = () => `<div class="seg" role="group" aria-label="Script">${[['d', 'देवनागरी'], ['m', 'മലയാളം'], ['i', 'Roman']]
    .map(([k, t]) => `<button data-do="script" data-k="${k}" aria-pressed="${state.script === k}">${t}</button>`).join('')}</div>`;

const canSpeak = () => 'speechSynthesis' in window && speechSynthesis.getVoices().find(v => /^(sa|hi)\b/i.test(v.lang));
const actions = id => `<div class="row">
    <button data-do="save" data-id="${id}" aria-pressed="${!!state.saved[id]}">${state.saved[id] ? 'Saved' : 'Save'}</button>
    <button data-do="copy" data-id="${id}">Copy</button>
    ${canSpeak() ? `<button data-do="speak" data-id="${id}">Listen</button>` : ''}</div>`;
const wordsHtml = d => `<h2>Word by word</h2><dl class="words">${d[2].split('|').map(w => w.split('='))
    .map(([a, b]) => `<div><dt lang="sa-Latn">${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;

// ---------- the peacock feather ----------
const FEATHER = (() => {
    const tones = ['#0a5c4c', '#127a55', '#3f8f3a', '#0d6e6a', '#7a8f22'];
    let barbs = '';
    for (let i = 0; i < 74; i++) {                    // barbs, from the foot of the shaft up around the eye
        const t = i / 73, y = 760 - t * 500, x = 250 + 46 * Math.sin(t * 1.7) - 30;
        const len = 60 + 165 * Math.sin(Math.min(1, t * 1.05) * Math.PI * .62), lift = 60 + t * 90;
        for (const side of [-1, 1]) {
            const ex = x + side * len, ey = y - lift + (i % 3) * 7;
            barbs += `<path d="M${x.toFixed()} ${y.toFixed()}Q${(x + side * len * .55).toFixed()} ${(y - 8).toFixed()} ${ex.toFixed()} ${ey.toFixed()}" stroke="${tones[(i + (side > 0 ? 2 : 0)) % 5]}"/>`;
        }
    }
    for (let i = 0; i <= 40; i++) {                   // the crown of barbs above the eye
        const a = Math.PI * (1 + i / 40), r = 205 + (i % 2) * 14;
        barbs += `<path d="M266 215Q${(266 + 130 * Math.cos(a)).toFixed()} ${(200 + 150 * Math.sin(a)).toFixed()} ${(266 + r * Math.cos(a)).toFixed()} ${(190 + (r - 20) * Math.sin(a)).toFixed()}" stroke="${tones[i % 5]}"/>`;
    }
    const drop = (w, up, down, cy) => `M266 ${cy - up}C${266 + w} ${cy - up} ${266 + w * 1.25} ${cy + down * .35} 266 ${cy + down}C${266 - w * 1.25} ${cy + down * .35} ${266 - w} ${cy - up} 266 ${cy - up}Z`;
    return `<svg class="feather" viewBox="0 0 520 800" aria-hidden="true"><g transform="rotate(14 260 400)">
      <g fill="none" stroke-width="5" stroke-linecap="round">${barbs}</g>
      <path d="M220 800Q232 520 266 260" fill="none" stroke="#fff1c4" stroke-width="7" stroke-linecap="round"/>
      <path d="${drop(130, 135, 170, 205)}" fill="#8fa828"/><path d="${drop(112, 118, 146, 205)}" fill="#b4551d"/>
      <path d="${drop(82, 88, 108, 208)}" fill="#19b5b2"/>
      <path d="M266 160c-13-24-60-12-54 32 5 38 40 60 54 78 14-18 49-40 54-78 6-44-41-56-54-32Z" fill="#141f6b"/>
      <path d="M226 186q4-20 20-20" fill="none" stroke="#6fe3dc" stroke-width="6" stroke-linecap="round"/></g></svg>`;
})();

// ---------- views ----------
let dayOff = 0, hide = 0, query = '', mood = '';

function viewToday() {
    const date = dateAt(dayOff), k = key(date), d = dailyFor(date), id = d[0], x = byId[id], done = state.days.includes(k), run = streak();
    const label = dayOff === 0 ? 'Today' : dayOff === -1 ? 'Yesterday' : date.toLocaleDateString(undefined, { weekday: 'long' });
    const read = Object.keys(state.read).length, next = state.last, nx = byId[next];
    return `<section class="hero big band">${FEATHER}<div class="in">
        <div class="head"><p>${label}, ${date.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}</p><h1>${esc(d[1])}</h1>
        <p><a href="${linkOf(id)}">Chapter ${x.c}, verse ${x.v}</a></p></div>
        ${slokaHtml(x)}<p class="english">${esc(x.e)}</p>${scripts()}${actions(id)}
        <div class="row"><button data-do="day" data-n="-1" ${dayOff <= -59 ? 'disabled' : ''}>Day before</button>${dayOff < 0 ? '<button data-do="day" data-n="1">Day after</button><button data-do="day" data-n="0">Today</button>' : ''}</div>
    </div></section>
    <section class="band"><div class="in two"><div>${wordsHtml(d)}</div><div><h2>Reflection</h2><p class="measure">${esc(d[3])}</p></div></div></section>
    <section class="band practice"><div class="in"><h2>${dayOff ? 'The practice that day' : 'Practice for today'}</h2>
        <p class="measure" style="margin:10px 0 18px">${esc(d[4])}</p>
        ${dayOff ? '' : `<button class="${done ? '' : 'fill'}" data-do="done" aria-pressed="${done}">${done ? 'Done today' : 'I did this today'}</button>`}
        <div class="week">${[-6, -5, -4, -3, -2, -1, 0].map(o => { const w = dateAt(o), on = state.days.includes(key(w));
            return `<span class="${on ? 'on' : ''}"><i></i>${w.toLocaleDateString(undefined, { weekday: 'short' })}<span hidden>${on ? ' done' : ' not done'}</span></span>`; }).join('')}</div>
        <p style="margin-top:12px">${run ? `${run} day${run > 1 ? 's' : ''} in a row.` : 'Mark a day done and your lamp lights up here.'}</p></div></section>
    <section class="band teal"><div class="in"><h2>${read ? 'Continue the whole Gita' : 'Read the whole Gita'}</h2>
        <p>${read} of 700 verses read. ${read ? 'Next' : 'Begin'}: chapter ${nx.c}, ${esc(CHAPTERS[nx.c - 1][2])}, verse ${nx.v}.</p>
        <a class="btn" href="${linkOf(next)}">${read ? 'Continue reading' : 'Start at the beginning'}</a></div></section>`;
}

function viewRead() {
    return `<section class="band"><div class="in"><h1>Eighteen chapters</h1><p class="dim measure" style="margin-top:10px">Read a chapter in one go, or open a verse and move through one at a time. Verses are counted as read when you move on to the next.</p>
    <ol class="list chapters">${CHAPTERS.map((c, i) => { const n = i + 1, r = verses.filter(x => x.c === n && state.read[idOf(x)]).length;
        return `<li><a href="#chapter-${n}"><span class="n">${n}</span><h3>${esc(c[2])}</h3><span class="dim">${esc(c[1])}, ${counts[n]} verses</span>
        <span>${esc(c[3])}<span class="bar" style="display:block" role="img" aria-label="${r} of ${counts[n]} read"><i style="width:${r / counts[n] * 100}%"></i></span></span></a></li>`; }).join('')}</ol>
    <p class="dim measure" style="margin-top:28px;font-size:15px">About the text: the Sanskrit is the traditional 700-verse text. The English was written for this app by Claude, an AI, directly from the Sanskrit. It has not been reviewed by a scholar, so for serious study compare it with a published translation. Some editions add an unnumbered question at the start of chapter 13, so their numbers there run one higher.</p></div></section>`;
}

function viewChapter(n) {
    const c = CHAPTERS[n - 1], vs = verses.filter(x => x.c === n), all = vs.every(x => state.read[idOf(x)]);
    return `<section class="hero band"><div class="in"><p><a href="#read">All chapters</a></p><h1 style="max-width:none">${n}. ${esc(c[2])}</h1>
        <p class="sloka" lang="sa" style="font-size:26px">${c[0]}</p><p class="english">${esc(c[3])}</p>${scripts()}</div></section>
    <section class="band" style="padding-top:0"><div class="in">${vs.map(x => { const id = idOf(x); return `<article class="verse">
        <div class="row"><a class="num" href="${linkOf(id)}">${id} ${x.s}</a><button data-do="save" data-id="${id}" aria-pressed="${!!state.saved[id]}">${state.saved[id] ? 'Saved' : 'Save'}</button></div>
        ${slokaHtml(x)}<p class="measure">${esc(x.e)}</p></article>`; }).join('')}
        <div class="row"><button class="${all ? '' : 'fill'}" data-do="chapter" data-n="${n}" aria-pressed="${all}">${all ? 'Chapter read' : 'Mark chapter as read'}</button>
        ${n < 18 ? `<a class="btn" href="#chapter-${n + 1}">Next: ${esc(CHAPTERS[n][2])}</a>` : ''}</div></div></section>`;
}

const HIDES = ['Show all', 'Hide some', 'First letters', 'Hide all'];
function memoHtml(x) {
    if (!hide) return slokaHtml(x);
    let n = 0;
    const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter('hi', { granularity: 'grapheme' }) : null;
    const first = w => seg ? [...seg.segment(w)][0].segment : w[0];
    const body = textOf(x).split(/(\s+)/).map(w => {
        if (!w.trim() || /^[।॥]+$/.test(w)) return esc(w);
        const i = n++;
        if (hide === 1 && i % 2 === 0) return esc(w);
        const f = hide === 2 ? first(w) : '';
        return `<button data-do="reveal" aria-label="Hidden word, tap to show">${esc(f)}<span class="veil">${esc(w.slice(f.length))}</span></button>`;
    }).join('');
    return `<p class="sloka ${state.script}">${body}</p>`;
}

function viewVerse(id) {
    const x = byId[id], i = verses.indexOf(x), p = verses[i - 1], n = verses[i + 1], d = study(id);
    return `<section class="hero band"><div class="in"><p><a href="#chapter-${x.c}">Chapter ${x.c}, ${esc(CHAPTERS[x.c - 1][2])}</a></p>
        <h1>${d ? esc(d[1]) : 'Verse ' + x.v}</h1><p>${id}, ${x.s} speaking</p><div id="memo">${memoHtml(x)}</div>
        ${hide ? '' : `<p class="english">${esc(x.e)}</p>`}${scripts()}${actions(id)}
        <div class="row">${p ? `<a class="btn" href="${linkOf(idOf(p))}">Previous</a>` : ''}${n ? `<button class="fill" data-do="next" data-id="${id}">Next verse</button>` : `<button class="fill" data-do="next" data-id="${id}">Finish the Gita</button>`}</div></div></section>
    <section class="band practice"><div class="in"><h2>Learn it by heart</h2><p class="measure" style="margin:8px 0 14px">Hide more words as you get to know the verse. Tap a hidden word to peek.</p>
        <div class="seg" role="group" aria-label="How much to hide">${HIDES.map((t, k) => `<button data-do="hide" data-n="${k}" aria-pressed="${hide === k}">${t}</button>`).join('')}</div></div></section>
    ${d ? `<section class="band"><div class="in two"><div>${wordsHtml(d)}</div><div><h2>Reflection</h2><p class="measure">${esc(d[3])}</p><h2 style="margin-top:24px">Practice</h2><p class="measure">${esc(d[4])}</p></div></div></section>` : ''}
    <section class="band" ${d ? 'style="padding-top:0"' : ''}><div class="in"><label for="note">My note</label><textarea id="note" data-id="${id}" placeholder="What does this verse say to you?">${esc(state.notes[id] || '')}</textarea></div></section>`;
}

const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f’']/g, '').toLowerCase();
const item = x => `<li><a href="${linkOf(idOf(x))}"><span class="n s">${idOf(x)}</span><span>${esc(x.e)}</span></a></li>`;
function results() {
    const q = query.trim();
    if (q) {
        const m = q.match(/^(\d{1,2})[\s.:,-]+(\d{1,2})$/), f = fold(q);
        const hits = m ? [byId[+m[1] + '.' + +m[2]]].filter(Boolean)
            : verses.filter(x => x.f.includes(f) || x.d.replace(/\n/g, ' ').includes(q) || x.m.includes(q));
        if (!hits.length) return `<p style="margin-top:24px">No verse found for “${esc(q)}”. Try one word, such as peace, or a number, such as 2.47.</p>`;
        return `<h2 style="margin-top:28px">${hits.length} verse${hits.length > 1 ? 's' : ''}${hits.length > 60 ? ', first 60 shown' : ''}</h2><ul class="list">${hits.slice(0, 60).map(item).join('')}</ul>`;
    }
    return `<h2 style="margin-top:28px">${esc(mood)}</h2><ul class="list">${MOODS[mood].map(i => item(byId[i])).join('')}</ul>`;
}
function viewFind() {
    mood = mood || Object.keys(MOODS)[0];
    verses.forEach(x => { x.f = x.f || fold(x.e + ' ' + x.i.replace(/\n/g, ' ')); x.m = x.m || malayalam(x.d).replace(/\n/g, ' '); });
    return `<section class="band"><div class="in"><h1>Find a verse</h1>
        <input type="search" id="q" style="margin-top:18px" aria-label="Search all 700 verses" placeholder="Search: peace, karma, 2.47, योग" value="${esc(query)}">
        <h2 style="margin-top:28px">When you feel</h2><div class="row chips">${Object.keys(MOODS).map(m => `<button data-do="mood" data-k="${esc(m)}" aria-pressed="${!query.trim() && m === mood}">${esc(m)}</button>`).join('')}</div>
        <div id="results" aria-live="polite">${results()}</div></div></section>`;
}

function viewJapa() {
    const today = state.japa[key(dateAt(0))] || 0, total = Object.values(state.japa).reduce((a, b) => a + b, 0);
    let beads = '';
    for (let i = 0; i < 108; i++) { const a = (i + 1) / 109 * 2 * Math.PI - Math.PI / 2; beads += `<circle class="${i < state.bead ? 'on' : ''}" cx="${(200 + 184 * Math.cos(a)).toFixed(1)}" cy="${(200 + 184 * Math.sin(a)).toFixed(1)}" r="4.6"/>`; }
    return `<section class="hero band" style="min-height:calc(100vh - 116px)"><div class="in japa"><h1 style="max-width:none">Japa</h1><p>Say your mantra once for each tap. One round is 108.</p>
        <button class="mala" id="mala" data-do="bead" aria-label="Count one"><svg viewBox="0 0 400 400" aria-hidden="true"><circle class="guru" cx="200" cy="16" r="9"/>${beads}</svg><b><span id="bead">${state.bead}</span><small>of 108</small></b></button>
        <p id="rounds">${today} round${today === 1 ? '' : 's'} today, ${total} in all</p>
        <div class="row"><button data-do="unbead">Undo one</button><button data-do="rebead">Start round again</button></div></div></section>`;
}

function viewSaved() {
    const order = x => verses.indexOf(byId[x]);
    const s = Object.keys(state.saved).sort((a, b) => order(a) - order(b)), n = Object.keys(state.notes).sort((a, b) => order(a) - order(b));
    return `<section class="band"><div class="in"><h1>Saved</h1>
        ${s.length ? `<ul class="list">${s.map(i => item(byId[i])).join('')}</ul>` : '<p class="measure" style="margin-top:14px">Nothing saved yet. Press Save on any verse and it will wait for you here.</p>'}
        <h2 style="margin-top:40px">My notes</h2>
        ${n.length ? `<ul class="list">${n.map(i => `<li><a href="${linkOf(i)}"><span class="n s">${i}</span><span style="white-space:pre-line">${esc(state.notes[i])}</span></a></li>`).join('')}</ul>` : '<p class="measure" style="margin-top:10px">Open a verse to write a note under it.</p>'}
        <p class="dim" style="margin-top:32px;font-size:15px">Saved verses, notes and progress stay in this browser only.</p></div></section>`;
}

// ---------- routing ----------
let shown = '';
function render(keep) {
    const h = location.hash.slice(1) || 'today', m = h.match(/^(chapter|verse)-(\d+)(?:-(\d+))?$/);
    if (h !== shown) { hide = 0; if (h === 'today') dayOff = 0; if ('speechSynthesis' in window) speechSynthesis.cancel(); }
    let tab = 'read', html;
    if (m && m[1] === 'chapter' && CHAPTERS[m[2] - 1]) html = viewChapter(+m[2]);
    else if (m && m[1] === 'verse' && byId[m[2] + '.' + m[3]]) html = viewVerse(m[2] + '.' + m[3]);
    else { tab = ['read', 'find', 'japa', 'saved'].includes(h) ? h : 'today'; html = { today: viewToday, read: viewRead, find: viewFind, japa: viewJapa, saved: viewSaved }[tab](); }
    app.innerHTML = html;
    document.querySelectorAll('nav a').forEach(a => a.hash === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (!keep) { scrollTo(0, 0); if (shown) app.focus({ preventScroll: true }); }
    shown = h;
}
// Redraw in place, then put keyboard focus back on the control that was used.
function redraw(b) {
    const { do: what, k, n, id } = b.dataset, y = scrollY;
    render(true); scrollTo(0, y);
    const again = [...app.querySelectorAll(`[data-do="${what}"]`)].find(e => e.dataset.k === k && e.dataset.n === n && e.dataset.id === id);
    if (again) again.focus({ preventScroll: true });
}

let timer;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => el.classList.remove('on'), 2400); }

function drawJapa() {
    const today = state.japa[key(dateAt(0))] || 0, total = Object.values(state.japa).reduce((a, b) => a + b, 0);
    $('#bead').textContent = state.bead;
    app.querySelectorAll('.mala circle:not(.guru)').forEach((c, i) => c.classList.toggle('on', i < state.bead));
    $('#rounds').textContent = `${today} round${today === 1 ? '' : 's'} today, ${total} in all`;
}

const act = {
    script(b) { state.script = b.dataset.k; save(); redraw(b); },
    save(b) {
        const id = b.dataset.id; if (state.saved[id]) delete state.saved[id]; else state.saved[id] = 1;
        save(); b.setAttribute('aria-pressed', !!state.saved[id]); b.textContent = state.saved[id] ? 'Saved' : 'Save';
    },
    copy(b) {
        const x = byId[b.dataset.id];
        const text = `${textOf(x)}\n\n${x.e}\n\nBhagavad Gita ${b.dataset.id}`;
        (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Verse copied'), () => toast('Copying is blocked here. Select the text instead.'));
    },
    speak(b) {
        if (speechSynthesis.speaking) return speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(byId[b.dataset.id].d.replace(/ऽ/g, '').replace(/[।॥]/g, ',')), v = canSpeak();
        u.voice = v; u.lang = v.lang; u.rate = .75; speechSynthesis.speak(u);
    },
    day(b) { const n = +b.dataset.n; dayOff = n ? Math.max(-59, Math.min(0, dayOff + n)) : 0; render(); },
    done(b) { const k = key(dateAt(0)), i = state.days.indexOf(k); if (i < 0) state.days.push(k); else state.days.splice(i, 1); save(); redraw(b); },
    chapter(b) {
        const n = +b.dataset.n, vs = verses.filter(x => x.c === n), all = vs.every(x => state.read[idOf(x)]);
        vs.forEach(x => { if (all) delete state.read[idOf(x)]; else state.read[idOf(x)] = 1; });
        if (!all && +state.last.split('.')[0] === n && n < 18) state.last = n + 1 + '.1';
        save(); redraw(b);
    },
    next(b) {
        const id = b.dataset.id, n = verses[verses.indexOf(byId[id]) + 1];
        state.read[id] = 1; state.last = n ? idOf(n) : '1.1'; save();
        if (n) location.hash = linkOf(idOf(n)); else { toast('You have reached the end of the Gita'); location.hash = '#read'; }
    },
    hide(b) { hide = +b.dataset.n; redraw(b); },
    reveal(b) { b.replaceWith(b.textContent); },
    mood(b) { mood = b.dataset.k; query = ''; redraw(b); },
    bead() {
        state.bead++;
        if (state.bead >= 108) { const k = key(dateAt(0)); state.bead = 0; state.japa[k] = (state.japa[k] || 0) + 1; toast('One round complete'); if (navigator.vibrate) navigator.vibrate(120); }
        save(); drawJapa();
    },
    unbead() { if (state.bead) { state.bead--; save(); drawJapa(); } },
    rebead() { state.bead = 0; save(); drawJapa(); },
};
app.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) act[b.dataset.do](b); });
app.addEventListener('input', e => {
    if (e.target.id === 'q') {
        query = e.target.value; $('#results').innerHTML = results();
        app.querySelectorAll('[data-do="mood"]').forEach(b => b.setAttribute('aria-pressed', !query.trim() && b.dataset.k === mood));
    }
    if (e.target.id === 'note') { const id = e.target.dataset.id, t = e.target.value; if (t.trim()) state.notes[id] = t; else delete state.notes[id]; save(); }
});
addEventListener('hashchange', () => render());

// A page left open overnight moves on to the new day's sloka.
let openedOn = key(dateAt(0));
document.addEventListener('visibilitychange', () => {
    if (document.hidden || openedOn === key(dateAt(0))) return;
    openedOn = key(dateAt(0));
    if (shown === 'today' && verses.length) { dayOff = 0; render(); }
});

const framed = self !== top;
if (!framed) $('#home').hidden = false;
if (!framed && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

fetch('verses.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(list => {
    verses = list;
    list.forEach(x => { byId[idOf(x)] = x; counts[x.c] = (counts[x.c] || 0) + 1; });
    if (!byId[state.last]) state.last = '1.1';
    render();
    // Voices load late in some browsers; add the Listen button once they arrive.
    if ('speechSynthesis' in window && !canSpeak()) speechSynthesis.addEventListener('voiceschanged', () => {
        if (canSpeak() && !app.querySelector('[data-do="speak"]') && (shown === 'today' || shown.startsWith('verse')) && document.activeElement.id !== 'note' && !hide) render(true);
    }, { once: true });
}).catch(() => { app.innerHTML = '<p class="band">The verses could not be loaded. Check your connection and reload the page.</p>'; });
}
