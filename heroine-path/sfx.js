// Sound effects for In His Name, made with the Web Audio API (no audio files).
// SFX.coin()    points earned
// SFX.down()    points taken back
// SFX.achieve() achievement or streak milestone
// SFX.unlock()  level beaten, legend unlocked
// SFX.muted / SFX.setMuted(bool) remembered per browser
const SFX = (() => {
  const KEY = "heroinePath.muted";
  let ctx = null, muted = false;
  try { muted = localStorage.getItem(KEY) === "1"; } catch {}

  function ac() {
    if (muted) return null;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    } catch { return null; }
  }

  // One shaped note. type: oscillator wave, f: Hz (or [from, to] for a slide)
  function note(c, { f, t = 0, d = .15, type = "square", vol = .12, attack = .005 }) {
    const o = c.createOscillator(), g = c.createGain(), at = c.currentTime + t;
    o.type = type;
    if (Array.isArray(f)) { o.frequency.setValueAtTime(f[0], at); o.frequency.exponentialRampToValueAtTime(f[1], at + d); }
    else o.frequency.setValueAtTime(f, at);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + attack);
    g.gain.exponentialRampToValueAtTime(.0001, at + d);
    o.connect(g).connect(c.destination);
    o.start(at); o.stop(at + d + .02);
  }

  function noise(c, { t = 0, d = .4, vol = .2, cutoff = 900 }) {
    const len = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), at = c.currentTime + t;
    s.buffer = buf; fl.type = "lowpass"; fl.frequency.value = cutoff;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + d);
    s.connect(fl).connect(g).connect(c.destination);
    s.start(at);
  }

  return {
    get muted() { return muted; },
    setMuted(m) { muted = !!m; try { localStorage.setItem(KEY, muted ? "1" : "0"); } catch {} },

    coin() {
      const c = ac(); if (!c) return;
      note(c, { f: 988, d: .08, vol: .09 });
      note(c, { f: 1319, t: .07, d: .22, vol: .09 });
    },

    down() {
      const c = ac(); if (!c) return;
      note(c, { f: [330, 140], d: .35, type: "sawtooth", vol: .08 });
    },

    achieve() {
      const c = ac(); if (!c) return;
      [784, 988, 1175, 1568].forEach((f, i) => note(c, { f, t: i * .08, d: .35, type: "triangle", vol: .14 }));
      note(c, { f: 2093, t: .32, d: .6, type: "sine", vol: .08 });
    },

    unlock() {
      const c = ac(); if (!c) return;
      noise(c, { d: .9, vol: .35, cutoff: 500 });                        // impact
      note(c, { f: [110, 40], d: .8, type: "sine", vol: .4 });           // boom
      const fan = [[392, 0.15], [523, 0.3], [659, 0.45], [784, 0.6]];    // rising fanfare
      fan.forEach(([f, t]) => { note(c, { f, t, d: .3, type: "sawtooth", vol: .07 }); note(c, { f: f / 2, t, d: .3, type: "square", vol: .05 }); });
      [523, 659, 784, 1047].forEach(f => note(c, { f, t: .8, d: 1.6, type: "triangle", vol: .09, attack: .02 })); // final chord
      note(c, { f: 1568, t: 1.0, d: 1.2, type: "sine", vol: .05 });     // shimmer
    },
  };
})();
