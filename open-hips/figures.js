'use strict';
/* Animated stick-figure demos for each exercise.
   Coordinates live in a 200×130 box; the floor is y=118; figures face right.
   Joints: h head, s shoulder, p pelvis, e/w elbow/wrist, k/f knee/foot;
   suffix 1 = near limb (solid), 2 = far limb (faded). bend curves the spine
   (+ arches the back up / back, − sags). Later frames override the first. */
const FIG = (() => {
  const SUPINE = { h: [46, 110], s: [60, 112], p: [98, 112], e1: [78, 116], w1: [96, 116], e2: [80, 115], w2: [98, 115],
    k1: [118, 88], f1: [132, 116], k2: [121, 90], f2: [136, 116] };
  const QUAD = { h: [121, 70], s: [108, 75], p: [70, 85], e1: [108, 95], w1: [108, 116], e2: [111, 95], w2: [111, 116],
    k1: [70, 116], f1: [42, 116], k2: [73, 116], f2: [45, 116], bend: 0 };
  const mirror = fr => {
    const o = {};
    for (const [k, v] of Object.entries(fr)) {
      if (!Array.isArray(v)) { o[k] = v; continue; }
      const sw = k.endsWith('1') ? k.slice(0, -1) + '2' : k.endsWith('2') ? k.slice(0, -1) + '1' : k;
      o[sw] = [200 - v[0], v[1]];
    }
    return o;
  };
  const cossackL = { h: [86, 38], s: [86, 52], p: [84, 90], e1: [74, 64], w1: [86, 70], e2: [98, 64], w2: [88, 70],
    k1: [58, 100], f1: [52, 116], k2: [116, 103], f2: [148, 116] };
  const ninetyA = { h: [100, 54], s: [100, 68], p: [100, 106], e1: [86, 88], w1: [78, 108], e2: [114, 88], w2: [122, 108],
    k1: [70, 110], f1: [64, 120], k2: [130, 110], f2: [134, 98] };

  return {
    breath: { frames: [{ ...SUPINE, e1: [74, 114], w1: [88, 104], e2: [70, 113], w2: [76, 104] }, { w1: [88, 98], bend: 4 }] },
    nadi: { front: true, frames: [{ h: [100, 52], s: [100, 66], p: [100, 104], e1: [86, 84], w1: [97, 61], e2: [116, 84], w2: [128, 106],
      k1: [70, 110], f1: [112, 114], k2: [130, 110], f2: [88, 114] }] },
    catcow: { frames: [{ ...QUAD, bend: 10, h: [117, 89] }, { bend: -8, h: [120, 61] }] },
    kegel: { glow: true, frames: [SUPINE] },
    quickflicks: { glow: true, frames: [SUPINE] },
    reverse: { glow: true, frames: [SUPINE, { bend: 3 }] },
    butterfly: { frames: [{ h: [97, 60], s: [94, 74], p: [90, 112], e1: [100, 94], w1: [103, 111], e2: [102, 94], w2: [105, 111],
      k1: [119, 98], f1: [102, 114], k2: [117, 95], f2: [104, 113] }] },
    pnfbutterfly: { frames: [{ h: [97, 60], s: [94, 74], p: [90, 112], e1: [106, 90], w1: [117, 98], e2: [108, 88], w2: [115, 95],
      k1: [119, 100], f1: [102, 114], k2: [117, 98], f2: [104, 113] }, { k1: [117, 90], k2: [115, 87], w1: [115, 88], w2: [113, 86], e1: [105, 84], e2: [107, 82] }] },
    recbutterfly: { frames: [{ ...SUPINE, k1: [124, 104], f1: [106, 115], k2: [119, 86], f2: [105, 110] }] },
    malasana: { frames: [{ h: [104, 50], s: [100, 63], p: [92, 100], e1: [118, 80], w1: [112, 64], e2: [116, 82], w2: [110, 66],
      k1: [121, 88], f1: [116, 116], k2: [123, 86], f2: [119, 116] }] },
    lowlunge: { frames: [{ h: [90, 37], s: [92, 50], p: [90, 88], e1: [103, 34], w1: [113, 17], e2: [105, 34], w2: [115, 17],
      k1: [120, 87], f1: [121, 116], k2: [72, 114], f2: [44, 116] }, { p: [93, 90], s: [93, 52], h: [91, 39], e1: [104, 36], w1: [114, 19], e2: [106, 36], w2: [116, 19] }] },
    lizard: { frames: [{ h: [131, 76], s: [118, 80], p: [86, 98], e1: [115, 98], w1: [112, 116], e2: [117, 98], w2: [114, 116],
      k1: [116, 92], f1: [120, 116], k2: [60, 114], f2: [32, 116] }] },
    pigeon: { frames: [{ h: [130, 98], s: [116, 102], p: [80, 108], e1: [134, 114], w1: [154, 116], e2: [136, 113], w2: [156, 115],
      k1: [108, 112], f1: [86, 116], k2: [50, 114], f2: [20, 116] }] },
    frog: { frames: [{ h: [137, 102], s: [124, 96], p: [90, 86], e1: [124, 116], w1: [144, 116], e2: [127, 116], w2: [147, 116],
      k1: [90, 116], f1: [62, 116], k2: [93, 116], f2: [65, 116] }, { p: [84, 88], s: [120, 98], h: [133, 104] }] },
    straddle: { front: true, frames: [{ h: [100, 56], s: [100, 70], p: [100, 108], e1: [88, 88], w1: [82, 108], e2: [112, 88], w2: [118, 108],
      k1: [70, 112], f1: [40, 116], k2: [130, 112], f2: [160, 116] }, { h: [100, 64], s: [100, 76], e1: [86, 94], w1: [78, 112], e2: [114, 94], w2: [122, 112] }] },
    happybaby: { frames: [{ h: [56, 110], s: [70, 112], p: [106, 112], e1: [78, 92], w1: [84, 72], e2: [80, 94], w2: [88, 72],
      k1: [86, 92], f1: [86, 62], k2: [90, 90], f2: [90, 60] }, { k1: [83, 93], f1: [80, 63], w1: [80, 73], k2: [93, 89], f2: [95, 60], w2: [91, 72] }] },
    supta: { strap: true, frames: [{ h: [46, 110], s: [60, 112], p: [98, 112], e1: [72, 94], w1: [84, 80], e2: [78, 116], w2: [96, 116],
      k1: [104, 82], f1: [110, 54], k2: [128, 114], f2: [156, 116] }] },
    gomukha: { frames: [{ h: [110, 63], s: [104, 76], p: [92, 112], e1: [114, 92], w1: [122, 102], e2: [116, 92], w2: [124, 100],
      k1: [122, 108], f1: [96, 114], k2: [121, 104], f2: [98, 110] }] },
    ninety: { front: true, frames: [ninetyA, { k1: [84, 84], f1: [76, 110], k2: [116, 84], f2: [124, 110] }, mirror(ninetyA)] },
    cars: { loop: true, period: 6, frames: [
      { h: [100, 6], s: [100, 20], p: [100, 58], e1: [88, 40], w1: [98, 56], e2: [116, 34], w2: [132, 30], k1: [101, 88], f1: [100, 116], k2: [101, 88], f2: [100, 116] },
      { k1: [130, 58], f1: [130, 87] },
      { k1: [112, 50], f1: [96, 70] },
      { k1: [82, 82], f1: [66, 104] }], wall: 136 },
    rockback: { frames: [QUAD, { p: [52, 96], s: [94, 90], h: [107, 86], e1: [104, 102], e2: [107, 102] }] },
    bridge: { frames: [{ ...SUPINE, s: [60, 114], h: [46, 112] }, { p: [96, 84], k1: [124, 80], k2: [127, 82], bend: 2 }] },
    goddess: { front: true, frames: [{ h: [100, 30], s: [100, 44], p: [100, 82], e1: [78, 42], w1: [78, 22], e2: [122, 42], w2: [122, 22],
      k1: [72, 96], f1: [70, 116], k2: [128, 96], f2: [130, 116] }, { h: [100, 34], s: [100, 48], p: [100, 86], e1: [78, 46], w1: [78, 26], e2: [122, 46], w2: [122, 26], k1: [70, 98], k2: [130, 98] }] },
    cossack: { front: true, frames: [cossackL, mirror(cossackL)] },
    plank: { frames: [{ h: [129, 88], s: [116, 92], p: [78, 104], e1: [116, 116], w1: [136, 116], e2: [119, 116], w2: [139, 116],
      k1: [59, 110], f1: [40, 116], k2: [62, 110], f2: [43, 116] }] },
    legsup: { wall: 152, frames: [{ h: [94, 110], s: [108, 112], p: [146, 112], e1: [124, 116], w1: [140, 116], e2: [126, 115], w2: [142, 115],
      k1: [147, 82], f1: [148, 54], k2: [146, 82], f2: [146, 54] }, { k1: [138, 84], f1: [128, 58], k2: [154, 84], f2: [162, 58] }] },
  };
})();

(() => {
  for (const def of Object.values(FIG)) {
    const base = { bend: 0, ...def.frames[0] };
    def.frames = def.frames.map((f, i) => i ? { ...base, ...f } : base);
    // Zoom to the figure: bounding box over all frames, padded, 200:130 aspect, floor at bottom.
    let x0 = 1e9, x1 = -1e9, y0 = 1e9;
    for (const f of def.frames) for (const v of Object.values(f)) if (Array.isArray(v)) {
      x0 = Math.min(x0, v[0] - 10); x1 = Math.max(x1, v[0] + 10); y0 = Math.min(y0, v[1] - 10);
    }
    if (def.wall) x1 = Math.max(x1, def.wall + 8);
    let w = Math.max(x1 - x0, 135), h = 126 - y0;
    if (w / h < 200 / 130) w = h * 200 / 130; else h = w * 130 / 200;
    const cx = (x0 + x1) / 2;
    def.vb = [cx - w / 2, 126 - h, w, h].map(n => +n.toFixed(1)).join(' ');
  }
})();

const ease = x => .5 - Math.cos(Math.PI * x) / 2;
function figFrame(def, t) {
  const fs = def.frames;
  if (fs.length === 1) return fs[0];
  let pos;
  if (def.loop) pos = (t % 1) * fs.length;
  else pos = Math.min(.9999, t) * (fs.length - 1);
  const i = Math.floor(pos), a = fs[i], b = fs[(i + 1) % fs.length], u = ease(pos - i);
  const o = {};
  for (const k of Object.keys(a)) {
    o[k] = Array.isArray(a[k]) ? [a[k][0] + (b[k][0] - a[k][0]) * u, a[k][1] + (b[k][1] - a[k][1]) * u] : a[k] + (b[k] - a[k]) * u;
  }
  return o;
}
function figMarkup(id, mirrored) {
  const def = FIG[id]; if (!def) return '';
  const wall = def.wall ? `<line x1="${def.wall}" y1="4" x2="${def.wall}" y2="118" class="fwall"/>` : '';
  return `<svg class="fig" data-fig="${id}" viewBox="${def.vb}" role="img" aria-label="Demonstration"${mirrored ? ' style="transform:scaleX(-1)"' : ''}>
    <rect x="-100" y="118" width="400" height="5" rx="2.5" class="fmat"/>${wall}
    <circle class="fglow" r="0"/><g class="far"><path class="a2"/><path class="l2"/></g>
    <path class="torso"/><line class="strap"/><g class="near"><path class="l1"/><path class="a1"/></g><circle class="head" r="8.5"/></svg>`;
}
function figDraw(svg, t, glow) {
  const def = FIG[svg.dataset.fig], f = figFrame(def, t);
  const P = k => f[k].join(' ');
  const q = s => svg.querySelector(s);
  q('.a1').setAttribute('d', `M${P('s')}L${P('e1')}L${P('w1')}`);
  q('.a2').setAttribute('d', `M${P('s')}L${P('e2')}L${P('w2')}`);
  q('.l1').setAttribute('d', `M${P('p')}L${P('k1')}L${P('f1')}`);
  q('.l2').setAttribute('d', `M${P('p')}L${P('k2')}L${P('f2')}`);
  const [px, py] = f.p, [sx, sy] = f.s, L = Math.hypot(sx - px, sy - py) || 1;
  const mx = (px + sx) / 2 + (sy - py) / L * f.bend * 2, my = (py + sy) / 2 - (sx - px) / L * f.bend * 2;
  q('.torso').setAttribute('d', `M${px} ${py}Q${mx} ${my} ${sx} ${sy}`);
  q('.head').setAttribute('cx', f.h[0]); q('.head').setAttribute('cy', f.h[1]);
  const st = q('.strap');
  if (def.strap) { st.setAttribute('x1', f.w1[0]); st.setAttribute('y1', f.w1[1]); st.setAttribute('x2', f.f1[0]); st.setAttribute('y2', f.f1[1]); }
  const g = q('.fglow');
  if (def.glow) { g.setAttribute('cx', px); g.setAttribute('cy', py - 2); g.setAttribute('r', 4 + 9 * (glow ?? t)); g.style.opacity = .25 + .55 * (glow ?? t); }
  svg.classList.toggle('front', !!def.front);
}
/* Library/preview animation: every visible .fig not driven by the player loops on its own. */
(function loop(now) {
  document.querySelectorAll('svg.fig:not(.driven)').forEach(svg => {
    if (!svg.getClientRects().length) return;
    const def = FIG[svg.dataset.fig];
    const period = def.period || (def.glow ? 3 : 4);
    const x = (now / 1000 / period) % 1;
    const t = def.loop ? x : (x < .5 ? x * 2 : 2 - x * 2);
    figDraw(svg, t);
  });
  requestAnimationFrame(loop);
})(0);
