/* Chess Coach engine: rules, move generation, evaluation and search.
   0x88 board. Works in the browser (window.ChessEngine) and in Node (module.exports). */
(function (root) {
'use strict';

const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
const WHITE = 8, BLACK = 16;
const TYPE = 7;
const VALUE = [0, 100, 320, 330, 500, 900, 0];
const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const LETTER = ['', '', 'N', 'B', 'R', 'Q', 'K'];
const FEN_CH = { p: P, n: N, b: B, r: R, q: Q, k: K };

const N_DIRS = [33, 31, 18, 14, -33, -31, -18, -14];
const B_DIRS = [15, 17, -15, -17];
const R_DIRS = [16, -16, 1, -1];
const K_DIRS = [15, 17, -15, -17, 16, -16, 1, -1];

// Flags
const F_NONE = 0, F_DOUBLE = 1, F_EP = 2, F_OO = 3, F_OOO = 4;

const sqName = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
const sqFrom = n => (parseInt(n[1], 10) - 1) * 16 + (n.charCodeAt(0) - 97);
const onBoard = s => (s & 0x88) === 0;

// Castle masks
const CMASK = new Array(128).fill(15);
CMASK[sqFrom('e1')] = 15 & ~3; CMASK[sqFrom('h1')] = 15 & ~1; CMASK[sqFrom('a1')] = 15 & ~2;
CMASK[sqFrom('e8')] = 15 & ~12; CMASK[sqFrom('h8')] = 15 & ~4; CMASK[sqFrom('a8')] = 15 & ~8;

// Zobrist (seeded so hashes are stable)
let seed = 0x9e3779b9;
function rnd() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; }
const ZP = []; for (let i = 0; i < 32 * 128; i++) ZP.push(rnd());
const ZSIDE = rnd();
const ZC = []; for (let i = 0; i < 16; i++) ZC.push(rnd());
const ZEP = []; for (let i = 0; i < 128; i++) ZEP.push(rnd());

// Piece-square tables, written from White's view, a8..h8 first row.
const PST_SRC = {
  [P]: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5,
        0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  [N]: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
        -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  [B]: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
        -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  [R]: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
        -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  [Q]: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5,
        0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  [K]: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
        -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
  KE: [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30,
       -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50]
};
// Convert to 0x88 lookups: PST[color][type][sq]
function buildPst(src) {
  const w = new Int16Array(128), b = new Int16Array(128);
  for (let i = 0; i < 64; i++) {
    const r = 7 - (i >> 3), f = i & 7;          // row 0 of src is rank 8
    w[r * 16 + f] = src[i];
    b[(7 - r) * 16 + f] = src[i];               // mirror for black
  }
  return { w, b };
}
const PST = {};
for (const k of [P, N, B, R, Q, K, 'KE']) PST[k] = buildPst(PST_SRC[k]);

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

class Position {
  constructor(fen) { this.load(fen || START_FEN); }

  load(fen) {
    this.b = new Int8Array(128);
    this.kings = { [WHITE]: -1, [BLACK]: -1 };
    this.hist = [];
    this.hash = 0;
    const parts = fen.trim().split(/\s+/);
    let r = 7, f = 0;
    for (const ch of parts[0]) {
      if (ch === '/') { r--; f = 0; }
      else if (/\d/.test(ch)) f += +ch;
      else {
        const t = FEN_CH[ch.toLowerCase()];
        const c = ch === ch.toUpperCase() ? WHITE : BLACK;
        this.put(r * 16 + f, t | c);
        f++;
      }
    }
    this.turn = (parts[1] || 'w') === 'w' ? WHITE : BLACK;
    if (this.turn === BLACK) this.hash ^= ZSIDE;
    const c = parts[2] || '-';
    this.castle = (c.includes('K') ? 1 : 0) | (c.includes('Q') ? 2 : 0) | (c.includes('k') ? 4 : 0) | (c.includes('q') ? 8 : 0);
    this.hash ^= ZC[this.castle];
    this.ep = (parts[3] && parts[3] !== '-') ? sqFrom(parts[3]) : -1;
    if (this.ep >= 0) this.hash ^= ZEP[this.ep];
    this.half = parseInt(parts[4] || '0', 10);
    this.full = parseInt(parts[5] || '1', 10);
    this.keys = [this.hash];
  }

  clone() { const p = new Position(this.fen()); return p; }

  put(s, p) { this.b[s] = p; this.hash ^= ZP[p * 128 + s]; if ((p & TYPE) === K) this.kings[p & 24] = s; }
  remove(s) { const p = this.b[s]; if (p) { this.hash ^= ZP[p * 128 + s]; this.b[s] = 0; } return p; }

  fen() {
    let out = '';
    for (let r = 7; r >= 0; r--) {
      let e = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.b[r * 16 + f];
        if (!p) { e++; continue; }
        if (e) { out += e; e = 0; }
        const ch = 'xpnbrqk'[p & TYPE];
        out += (p & WHITE) ? ch.toUpperCase() : ch;
      }
      if (e) out += e;
      if (r) out += '/';
    }
    let c = (this.castle & 1 ? 'K' : '') + (this.castle & 2 ? 'Q' : '') + (this.castle & 4 ? 'k' : '') + (this.castle & 8 ? 'q' : '');
    return `${out} ${this.turn === WHITE ? 'w' : 'b'} ${c || '-'} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`;
  }

  attacked(s, by) {
    const b = this.b;
    // pawns
    if (by === WHITE) {
      if (onBoard(s - 15) && b[s - 15] === (P | WHITE)) return true;
      if (onBoard(s - 17) && b[s - 17] === (P | WHITE)) return true;
    } else {
      if (onBoard(s + 15) && b[s + 15] === (P | BLACK)) return true;
      if (onBoard(s + 17) && b[s + 17] === (P | BLACK)) return true;
    }
    for (const d of N_DIRS) { const t = s + d; if (onBoard(t) && b[t] === (N | by)) return true; }
    for (const d of K_DIRS) { const t = s + d; if (onBoard(t) && b[t] === (K | by)) return true; }
    for (const d of B_DIRS) {
      let t = s + d;
      while (onBoard(t)) { const p = b[t]; if (p) { if ((p & 24) === by && ((p & TYPE) === B || (p & TYPE) === Q)) return true; break; } t += d; }
    }
    for (const d of R_DIRS) {
      let t = s + d;
      while (onBoard(t)) { const p = b[t]; if (p) { if ((p & 24) === by && ((p & TYPE) === R || (p & TYPE) === Q)) return true; break; } t += d; }
    }
    return false;
  }

  // List of squares of `by` pieces attacking s (used by the coach).
  attackers(s, by) {
    const out = [], b = this.b;
    const pd = by === WHITE ? [-15, -17] : [15, 17];
    for (const d of pd) { const t = s + d; if (onBoard(t) && b[t] === (P | by)) out.push(t); }
    for (const d of N_DIRS) { const t = s + d; if (onBoard(t) && b[t] === (N | by)) out.push(t); }
    for (const d of K_DIRS) { const t = s + d; if (onBoard(t) && b[t] === (K | by)) out.push(t); }
    for (const [dirs, t1] of [[B_DIRS, B], [R_DIRS, R]]) {
      for (const d of dirs) {
        let t = s + d;
        while (onBoard(t)) { const p = b[t]; if (p) { if ((p & 24) === by && ((p & TYPE) === t1 || (p & TYPE) === Q)) out.push(t); break; } t += d; }
      }
    }
    return out;
  }

  inCheck(side) { side = side || this.turn; return this.attacked(this.kings[side], side ^ 24); }

  pseudo(capsOnly) {
    const moves = [], b = this.b, us = this.turn, them = us ^ 24;
    const add = (from, to, piece, flag, promo) => {
      moves.push({ from, to, piece, cap: flag === F_EP ? (P | them) : b[to], flag: flag || 0, promo: promo || 0 });
    };
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (!p || (p & 24) !== us) continue;
      const t = p & TYPE;
      if (t === P) {
        const fwd = us === WHITE ? 16 : -16;
        const startRank = us === WHITE ? 1 : 6, lastRank = us === WHITE ? 7 : 0;
        const one = s + fwd;
        const pushPromo = (to, cap) => {
          if ((to >> 4) === lastRank) for (const pr of [Q, R, B, N]) add(s, to, p, 0, pr | us);
          else add(s, to, p, 0);
        };
        if (!capsOnly || (one >> 4) === lastRank) {
          if (onBoard(one) && !b[one]) {
            pushPromo(one);
            if (!capsOnly && (s >> 4) === startRank && !b[one + fwd]) add(s, one + fwd, p, F_DOUBLE);
          }
        }
        for (const d of [fwd - 1, fwd + 1]) {
          const to = s + d;
          if (!onBoard(to)) continue;
          if (b[to] && (b[to] & 24) === them) pushPromo(to);
          else if (to === this.ep) add(s, to, p, F_EP);
        }
      } else if (t === N || t === K) {
        for (const d of (t === N ? N_DIRS : K_DIRS)) {
          const to = s + d;
          if (!onBoard(to)) continue;
          const q = b[to];
          if (q ? (q & 24) === them : !capsOnly) add(s, to, p, 0);
        }
        if (t === K && !capsOnly) this.castles(s, add);
      } else {
        const dirs = t === B ? B_DIRS : t === R ? R_DIRS : K_DIRS;
        for (const d of dirs) {
          let to = s + d;
          while (onBoard(to)) {
            const q = b[to];
            if (q) { if ((q & 24) === them) add(s, to, p, 0); break; }
            if (!capsOnly) add(s, to, p, 0);
            to += d;
          }
        }
      }
    }
    return moves;
  }

  castles(s, add) {
    const us = this.turn, them = us ^ 24, b = this.b;
    const home = us === WHITE ? 4 : 0x74;
    if (s !== home) return;
    const kBit = us === WHITE ? 1 : 4, qBit = us === WHITE ? 2 : 8;
    if ((this.castle & kBit) && !b[s + 1] && !b[s + 2] && b[s + 3] === (R | us) &&
        !this.attacked(s, them) && !this.attacked(s + 1, them) && !this.attacked(s + 2, them)) add(s, s + 2, K | us, F_OO);
    if ((this.castle & qBit) && !b[s - 1] && !b[s - 2] && !b[s - 3] && b[s - 4] === (R | us) &&
        !this.attacked(s, them) && !this.attacked(s - 1, them) && !this.attacked(s - 2, them)) add(s, s - 2, K | us, F_OOO);
  }

  make(m) {
    const us = this.turn;
    this.hist.push({ m, castle: this.castle, ep: this.ep, half: this.half, hash: this.hash });
    this.hash ^= ZC[this.castle];
    if (this.ep >= 0) this.hash ^= ZEP[this.ep];
    this.remove(m.from);
    if (m.flag === F_EP) this.remove(m.to + (us === WHITE ? -16 : 16));
    else if (m.cap) this.remove(m.to);
    this.put(m.to, m.promo || m.piece);
    if (m.flag === F_OO) { this.put(m.to - 1, this.remove(m.to + 1)); }
    else if (m.flag === F_OOO) { this.put(m.to + 1, this.remove(m.to - 2)); }
    this.castle &= CMASK[m.from] & CMASK[m.to];
    this.ep = m.flag === F_DOUBLE ? (m.from + m.to) >> 1 : -1;
    this.hash ^= ZC[this.castle];
    if (this.ep >= 0) this.hash ^= ZEP[this.ep];
    this.half = (m.cap || (m.piece & TYPE) === P) ? 0 : this.half + 1;
    if (us === BLACK) this.full++;
    this.turn ^= 24;
    this.hash ^= ZSIDE;
    this.keys.push(this.hash);
  }

  unmake() {
    const h = this.hist.pop();
    const m = h.m;
    this.keys.pop();
    this.turn ^= 24;
    const us = this.turn;
    if (us === BLACK) this.full--;
    if (m.flag === F_OO) { this.put(m.to + 1, this.remove(m.to - 1)); }
    else if (m.flag === F_OOO) { this.put(m.to - 2, this.remove(m.to + 1)); }
    this.remove(m.to);
    this.put(m.from, m.piece);
    if (m.flag === F_EP) this.put(m.to + (us === WHITE ? -16 : 16), m.cap);
    else if (m.cap) this.put(m.to, m.cap);
    this.castle = h.castle; this.ep = h.ep; this.half = h.half; this.hash = h.hash;
  }

  legal() {
    const out = [], us = this.turn;
    for (const m of this.pseudo(false)) {
      this.make(m);
      if (!this.attacked(this.kings[us], us ^ 24)) out.push(m);
      this.unmake();
    }
    return out;
  }

  // Null move (for coach threat detection only)
  makeNull() {
    this.hist.push({ m: null, castle: this.castle, ep: this.ep, half: this.half, hash: this.hash });
    if (this.ep >= 0) this.hash ^= ZEP[this.ep];
    this.ep = -1; this.turn ^= 24; this.hash ^= ZSIDE; this.keys.push(this.hash);
  }
  unmakeNull() {
    const h = this.hist.pop(); this.keys.pop(); this.turn ^= 24;
    this.ep = h.ep; this.hash = h.hash; this.castle = h.castle; this.half = h.half;
  }

  repetitions() {
    let n = 0; const k = this.hash;
    for (let i = this.keys.length - 1, lim = Math.max(0, this.keys.length - 1 - this.half); i >= lim; i -= 1) if (this.keys[i] === k) n++;
    return n;
  }

  insufficient() {
    const minors = [], b = this.b;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const t = b[s] & TYPE;
      if (!t || t === K) continue;
      if (t === P || t === R || t === Q) return false;
      minors.push({ t, s, c: b[s] & 24 });
    }
    if (minors.length <= 1) return true;
    if (minors.every(m => m.t === B)) {
      const col = s => ((s >> 4) + (s & 7)) & 1;
      return minors.every(m => col(m.s) === col(minors[0].s));
    }
    return false;
  }

  // Result: null while playing, else {result:'1-0'|'0-1'|'1/2-1/2', reason}
  status(legalMoves) {
    const moves = legalMoves || this.legal();
    if (!moves.length) {
      if (this.inCheck()) return { result: this.turn === WHITE ? '0-1' : '1-0', reason: 'checkmate' };
      return { result: '1/2-1/2', reason: 'stalemate' };
    }
    if (this.half >= 100) return { result: '1/2-1/2', reason: 'fifty-move rule' };
    if (this.repetitions() >= 3) return { result: '1/2-1/2', reason: 'threefold repetition' };
    if (this.insufficient()) return { result: '1/2-1/2', reason: 'insufficient material' };
    return null;
  }

  san(m, legalMoves) {
    const moves = legalMoves || this.legal();
    let s;
    const t = m.piece & TYPE;
    if (m.flag === F_OO) s = 'O-O';
    else if (m.flag === F_OOO) s = 'O-O-O';
    else {
      s = '';
      if (t === P) {
        if (m.cap) s += 'abcdefgh'[m.from & 7] + 'x';
        s += sqName(m.to);
        if (m.promo) s += '=' + LETTER[m.promo & TYPE];
      } else {
        s += LETTER[t];
        const amb = moves.filter(o => o !== m && o.piece === m.piece && o.to === m.to && o.from !== m.from);
        if (amb.length) {
          const sameFile = amb.some(o => (o.from & 7) === (m.from & 7));
          const sameRank = amb.some(o => (o.from >> 4) === (m.from >> 4));
          if (!sameFile) s += 'abcdefgh'[m.from & 7];
          else if (!sameRank) s += (m.from >> 4) + 1;
          else s += sqName(m.from);
        }
        if (m.cap) s += 'x';
        s += sqName(m.to);
      }
    }
    this.make(m);
    if (this.inCheck()) s += this.legal().length ? '+' : '#';
    this.unmake();
    return s;
  }

  uci(m) { return sqName(m.from) + sqName(m.to) + (m.promo ? 'nbrq'[(m.promo & TYPE) - 2] : ''); }

  findUci(u) {
    return this.legal().find(m => this.uci(m) === u) || null;
  }

  // ---------- Evaluation ----------
  evaluate() {
    const b = this.b;
    let mg = 0, nonPawn = 0, wb = 0, bb = 0;
    let wK = 0, bK = 0;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s]; if (!p) continue;
      const t = p & TYPE, white = (p & WHITE) !== 0;
      if (t !== P && t !== K) nonPawn += VALUE[t];
      if (t === B) { if (white) wb++; else bb++; }
      if (t === K) { if (white) wK = s; else bK = s; continue; }
      const v = VALUE[t] + (white ? PST[t].w[s] : PST[t].b[s]);
      mg += white ? v : -v;
    }
    const endgame = nonPawn <= 1300 * 2 ? 1 : 0;
    const kt = endgame ? PST.KE : PST[K];
    mg += kt.w[wK] - kt.b[bK];
    if (wb >= 2) mg += 30; if (bb >= 2) mg -= 30;
    return this.turn === WHITE ? mg : -mg;
  }

  material(side) {
    let v = 0;
    for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } const p = this.b[s]; if (p && (p & 24) === side) v += VALUE[p & TYPE]; }
    return v;
  }
}

// ---------- Search ----------
const MATE = 100000;
const INF = 1000000;

class Searcher {
  constructor(pos) {
    this.pos = pos;
    this.tt = new Map();
    this.killers = [];
    this.nodes = 0;
    this.stop = false;
    this.deadline = Infinity;
  }

  timeUp() {
    if ((++this.nodes & 1023) === 0 && Date.now() > this.deadline) this.stop = true;
    return this.stop;
  }

  order(moves, ply, ttMove) {
    const k = this.killers[ply] || [];
    for (const m of moves) {
      let sc = 0;
      if (ttMove && m.from === ttMove.from && m.to === ttMove.to && m.promo === ttMove.promo) sc = 1e6;
      else if (m.cap) sc = 1e5 + VALUE[m.cap & TYPE] * 10 - VALUE[m.piece & TYPE] / 10;
      else if (m.promo) sc = 9e4;
      else if (k[0] && k[0].from === m.from && k[0].to === m.to) sc = 8e4;
      else if (k[1] && k[1].from === m.from && k[1].to === m.to) sc = 7e4;
      m._o = sc;
    }
    moves.sort((a, b) => b._o - a._o);
    return moves;
  }

  quiesce(alpha, beta, ply) {
    if (this.timeUp()) return 0;
    const pos = this.pos;
    const stand = pos.evaluate();
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (ply > 40) return stand;
    const us = pos.turn;
    const moves = this.order(pos.pseudo(true), ply, null);
    for (const m of moves) {
      if (stand + VALUE[m.cap & TYPE] + (m.promo ? 800 : 0) + 200 < alpha) continue; // delta pruning
      pos.make(m);
      if (pos.attacked(pos.kings[us], us ^ 24)) { pos.unmake(); continue; }
      const sc = -this.quiesce(-beta, -alpha, ply + 1);
      pos.unmake();
      if (this.stop) return 0;
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }

  negamax(depth, alpha, beta, ply) {
    const pos = this.pos;
    if (ply > 0) {
      if (pos.half >= 100 || pos.repetitions() >= 2 || pos.insufficient()) return 0;
    }
    const check = pos.inCheck();
    if (check) depth++;
    if (depth <= 0) return this.quiesce(alpha, beta, ply);
    if (this.timeUp()) return 0;
    const us = pos.turn;
    const ttMove = this.tt.get(pos.hash);
    const moves = this.order(pos.pseudo(false), ply, ttMove);
    let legal = 0, best = -INF, bestMove = null;
    for (const m of moves) {
      pos.make(m);
      if (pos.attacked(pos.kings[us], us ^ 24)) { pos.unmake(); continue; }
      legal++;
      let sc;
      if (legal === 1) sc = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
      else {
        sc = -this.negamax(depth - 1, -alpha - 1, -alpha, ply + 1);
        if (sc > alpha && sc < beta) sc = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
      }
      pos.unmake();
      if (this.stop) return 0;
      if (sc > best) { best = sc; bestMove = m; }
      if (sc > alpha) alpha = sc;
      if (alpha >= beta) {
        if (!m.cap) {
          const k = this.killers[ply] || (this.killers[ply] = []);
          if (!k[0] || k[0].from !== m.from || k[0].to !== m.to) { k[1] = k[0]; k[0] = m; }
        }
        break;
      }
    }
    if (!legal) return check ? -MATE + ply : 0;
    if (bestMove) {
      if (this.tt.size > 400000) this.tt.clear();
      this.tt.set(pos.hash, bestMove);
    }
    return best;
  }

  // Best move with iterative deepening. Returns {move, score, depth, pv}
  best(maxDepth, timeMs) {
    const pos = this.pos;
    this.deadline = Date.now() + (timeMs || 1e9);
    this.stop = false;
    let root = pos.legal();
    if (!root.length) return null;
    let result = { move: root[0], score: 0, depth: 0 };
    for (let d = 1; d <= maxDepth; d++) {
      let alpha = -INF, bestSc = -INF, bestM = null;
      const ttm = this.tt.get(pos.hash);
      root = this.order(root, 0, result.move || ttm);
      for (const m of root) {
        pos.make(m);
        let sc;
        if (!bestM) sc = -this.negamax(d - 1, -INF, -alpha, 1);
        else {
          sc = -this.negamax(d - 1, -alpha - 1, -alpha, 1);
          if (sc > alpha && !this.stop) sc = -this.negamax(d - 1, -INF, -alpha, 1);
        }
        pos.unmake();
        if (this.stop) break;
        if (sc > bestSc) { bestSc = sc; bestM = m; }
        if (sc > alpha) alpha = sc;
      }
      if (this.stop && !bestM) break;
      if (bestM) {
        // Partial iteration still yields a move at least as good as the previous best (searched first).
        result = { move: bestM, score: bestSc, depth: this.stop ? d - 1 : d };
        this.tt.set(pos.hash, bestM);
      }
      if (this.stop || Math.abs(bestSc) > MATE - 500) break;
    }
    return result;
  }

  // Exact score for every root move (used by the coach and by weaker coaches).
  // Returns sorted [{move, score}] from the side to move's point of view.
  analyze(maxDepth, timeMs) {
    const pos = this.pos;
    this.deadline = Date.now() + (timeMs || 1e9);
    this.stop = false;
    const root = pos.legal();
    if (!root.length) return { list: [], depth: 0 };
    let last = root.map(m => ({ move: m, score: 0 }));
    let done = 0;
    for (let d = 1; d <= maxDepth; d++) {
      const cur = [];
      for (const e of last) {
        pos.make(e.move);
        const sc = -this.negamax(d - 1, -INF, INF, 1);
        pos.unmake();
        if (this.stop) break;
        cur.push({ move: e.move, score: sc });
      }
      if (this.stop) break;
      cur.sort((a, b) => b.score - a.score);
      last = cur; done = d;
      if (Math.abs(cur[0].score) > MATE - 500 && d >= 2) break;
    }
    return { list: last, depth: done };
  }
}

const api = { Position, Searcher, P, N, B, R, Q, K, WHITE, BLACK, TYPE, VALUE, NAMES, MATE, INF,
  F_OO, F_OOO, F_EP, F_DOUBLE, sqName, sqFrom, START_FEN };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.ChessEngine = api;
})(typeof window !== 'undefined' ? window : this);
