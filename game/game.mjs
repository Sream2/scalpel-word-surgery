// game.mjs — core logic for SCALPEL, a word-surgery game.
// Pure and deterministic: all randomness flows through a seeded RNG so the
// grader run (main.ts) and the test suite reproduce exactly. The browser
// build (index.html) inlines this same logic via build.mjs.
import { WORDS, COMMON } from './vendor/words.mjs';

export const WORD_SET = new Set(WORDS);
export const COMMON_SET = new Set(COMMON);
export const MIN_LEN = 3;
export const MAX_LEN = 8;
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

// ---- seeded RNG (mulberry32) -------------------------------------------------
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function rngInt(rng, n) { return Math.floor(rng() * n); }
export function rngPick(rng, arr) { return arr[rngInt(rng, arr.length)]; }

// ---- operations --------------------------------------------------------------
// An op is one surgical move: { type, index, letter? }
//   transplant: replace letter at index with `letter`
//   graft:      insert `letter` before index (index may equal length)
//   excise:     delete letter at index
//   rotate:     swap letters at index and index+1
export function applyOp(word, op) {
  const n = word.length;
  switch (op.type) {
    case 'transplant': {
      if (op.index < 0 || op.index >= n || !LETTERS.includes(op.letter)) return null;
      if (word[op.index] === op.letter) return null; // no-op is not a move
      return word.slice(0, op.index) + op.letter + word.slice(op.index + 1);
    }
    case 'graft': {
      if (op.index < 0 || op.index > n || !LETTERS.includes(op.letter)) return null;
      if (n >= MAX_LEN) return null;
      return word.slice(0, op.index) + op.letter + word.slice(op.index);
    }
    case 'excise': {
      if (op.index < 0 || op.index >= n) return null;
      if (n <= MIN_LEN) return null;
      return word.slice(0, op.index) + word.slice(op.index + 1);
    }
    case 'rotate': {
      if (op.index < 0 || op.index >= n - 1) return null;
      if (word[op.index] === word[op.index + 1]) return null;
      return word.slice(0, op.index) + word[op.index + 1] + word[op.index] + word.slice(op.index + 2);
    }
    default: return null;
  }
}

// Derive the single op that turns `from` into `to`, or null if it takes ≠1 op.
export function deriveOp(from, to) {
  if (from === to) return null;
  const a = from, b = to;
  if (a.length === b.length) {
    const diff = [];
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff.push(i);
    if (diff.length === 1) return { type: 'transplant', index: diff[0], letter: b[diff[0]] };
    if (diff.length === 2 && diff[1] === diff[0] + 1 &&
        a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]) {
      return { type: 'rotate', index: diff[0] };
    }
    return null;
  }
  if (b.length === a.length + 1) {           // graft: find insertion point
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (a.slice(i) === b.slice(i + 1)) return { type: 'graft', index: i, letter: b[i] };
    return null;
  }
  if (b.length === a.length - 1) {           // excise: find deletion point
    let i = 0;
    while (i < b.length && a[i] === b[i]) i++;
    if (a.slice(i + 1) === b.slice(i)) return { type: 'excise', index: i };
    return null;
  }
  return null;
}

export function isWord(w) { return WORD_SET.has(w); }

// Validate a proposed move from `current` to `candidate`.
export function validateMove(current, candidate) {
  if (typeof candidate !== 'string' || !/^[a-z]+$/.test(candidate)) {
    return { ok: false, reason: 'not-letters' };
  }
  if (candidate.length < MIN_LEN || candidate.length > MAX_LEN) {
    return { ok: false, reason: 'length' };
  }
  const op = deriveOp(current, candidate);
  if (!op) return { ok: false, reason: 'not-one-op' };
  if (!isWord(candidate)) return { ok: false, reason: 'not-a-word' };
  return { ok: true, op };
}

// All legal one-op neighbors of `word`: [{ word, op }] (memoized — BFS-heavy code
// revisits the same words constantly).
const neighborCache = new Map();
export function neighbors(word) {
  const hit = neighborCache.get(word);
  if (hit) return hit;
  const out = [];
  const seen = new Set();
  const push = (op) => {
    const w = applyOp(word, op);
    if (w && !seen.has(w) && WORD_SET.has(w)) { seen.add(w); out.push({ word: w, op }); }
  };
  const n = word.length;
  for (let i = 0; i < n; i++) for (const c of LETTERS) push({ type: 'transplant', index: i, letter: c });
  for (let i = 0; i <= n; i++) for (const c of LETTERS) push({ type: 'graft', index: i, letter: c });
  for (let i = 0; i < n; i++) push({ type: 'excise', index: i });
  for (let i = 0; i < n - 1; i++) push({ type: 'rotate', index: i });
  if (neighborCache.size > 40000) neighborCache.clear();
  neighborCache.set(word, out);
  return out;
}

export function describeOp(op, from, to) {
  const pos = op.index + 1;
  switch (op.type) {
    case 'transplant': return `Transplant ${from[op.index].toUpperCase()}→${op.letter.toUpperCase()} at position ${pos}: ${from.toUpperCase()} → ${to.toUpperCase()}`;
    case 'graft': return `Graft ${op.letter.toUpperCase()} at position ${pos}: ${from.toUpperCase()} → ${to.toUpperCase()}`;
    case 'excise': return `Excise ${from[op.index].toUpperCase()} at position ${pos}: ${from.toUpperCase()} → ${to.toUpperCase()}`;
    case 'rotate': return `Rotate positions ${pos}–${pos + 1}: ${from.toUpperCase()} → ${to.toUpperCase()}`;
    default: return `${from.toUpperCase()} → ${to.toUpperCase()}`;
  }
}

// ---- shortest path (bidirectional BFS) ---------------------------------------
// Returns the word path [start, ..., target] or null. maxDepth bounds search.
export function bfsPath(start, target, maxDepth = 10) {
  if (start === target) return [start];
  // parent maps: fromStart[w] = previous word toward start; fromTarget likewise.
  const fromStart = new Map([[start, null]]);
  const fromTarget = new Map([[target, null]]);
  let frontA = [start], frontB = [target];
  let depthA = 0, depthB = 0;
  const join = (meet) => {
    const left = [];
    let cur = meet;
    while (cur !== null) { left.unshift(cur); cur = fromStart.get(cur); }
    const right = [];
    cur = fromTarget.get(meet);
    while (cur !== null) { right.push(cur); cur = fromTarget.get(cur); }
    return left.concat(right);
  };
  while (frontA.length && frontB.length && depthA + depthB < maxDepth) {
    // expand the smaller frontier
    const expandA = frontA.length <= frontB.length;
    const front = expandA ? frontA : frontB;
    const own = expandA ? fromStart : fromTarget;
    const other = expandA ? fromTarget : fromStart;
    const next = [];
    for (const w of front) {
      for (const { word: nb } of neighbors(w)) {
        if (own.has(nb)) continue;
        own.set(nb, w);
        if (other.has(nb)) return join(nb);
        next.push(nb);
      }
    }
    if (expandA) { frontA = next; depthA++; } else { frontB = next; depthB++; }
  }
  return null;
}

export function parOf(start, target, maxDepth = 10) {
  const p = bfsPath(start, target, maxDepth);
  return p ? p.length - 1 : null;
}

// BFS distances from `start` up to maxDepth: Map word -> depth.
export function bfsDepths(start, maxDepth) {
  const depth = new Map([[start, 0]]);
  let frontier = [start];
  for (let d = 1; d <= maxDepth; d++) {
    const next = [];
    for (const w of frontier) {
      for (const { word: nb } of neighbors(w)) {
        if (!depth.has(nb)) { depth.set(nb, d); next.push(nb); }
      }
    }
    frontier = next;
    if (frontier.length === 0) break;
  }
  return depth;
}

// ---- difficulties & puzzle generation ---------------------------------------
export const DIFFICULTIES = {
  intern:  { label: 'Intern',  len: [3, 4], par: [3, 4], seconds: 0,   hintCost: 75 },
  surgeon: { label: 'Surgeon', len: [4, 5], par: [4, 6], seconds: 120, hintCost: 75 },
  chief:   { label: 'Chief',   len: [5, 7], par: [5, 8], seconds: 90,  hintCost: 150 },
};

const COMMON_BY_LEN = new Map();
for (const w of COMMON) {
  if (!COMMON_BY_LEN.has(w.length)) COMMON_BY_LEN.set(w.length, []);
  COMMON_BY_LEN.get(w.length).push(w);
}
function commonInBand(lenBand) {
  const out = [];
  for (let l = lenBand[0]; l <= lenBand[1]; l++) out.push(...(COMMON_BY_LEN.get(l) || []));
  return out;
}

// The common pool (google-10000) contains words that read as proper names or
// abbreviations (joe, xxx, ctrl…). They are legal moves mid-game, but as
// puzzle endpoints they make a puzzle feel broken, so endpoints exclude them.
export const NAME_LIKE_ENDPOINTS = new Set((
  'joe jean tom sam sue roy ted tim ken ron jim rob guy max chase grant mason ' +
  'hunter reed cole greg jeff keith luke neil owen ross todd troy walt andy eric ' +
  'gary glen hugh joan john josh judy kate kurt kyle leon lisa lynn mary matt mike ' +
  'nick paul pete phil rick ruth sara sean stan tony jun jon ann ada ata ati aus ' +
  'aaa abc abs acc ads aka ala apr apt arg atm aud aug ave avg eds eos tos bbs cst ' +
  'ctrl fwd gps hrs hwy lbs lcd mpg mph mrs msg pct phys ppm pst pts pty qty rpm ' +
  'std str xxx yrs comm ext geo mia rom sig jenny jesse costa'
).split(' '));
const VOWELLESS_OK = new Set(['cry', 'dry', 'fly', 'gym', 'myth', 'sky', 'spy', 'sync', 'thy', 'try', 'why']);
export function isEndpointOk(w) {
  if (NAME_LIKE_ENDPOINTS.has(w)) return false;
  if (!/[aeiou]/.test(w) && !VOWELLESS_OK.has(w)) return false;
  return true;
}

// Generate a puzzle: friendly start/target, BFS-verified par inside the band.
// Intern additionally prefers paths whose intermediate words are all common,
// non-name-like words — a first game should never demand obscure vocabulary.
export function generatePuzzle(rng, difficultyKey = 'surgeon') {
  const diff = DIFFICULTIES[difficultyKey] || DIFFICULTIES.surgeon;
  const starts = commonInBand(diff.len).filter(isEndpointOk);
  let fallback = null;
  for (let attempt = 0; attempt < 60; attempt++) {
    const start = rngPick(rng, starts);
    // BFS outward, stopping once we hold enough in-band common targets.
    const depth = new Map([[start, 0]]);
    const candidates = [];
    let frontier = [start];
    for (let d = 1; d <= diff.par[1] && frontier.length; d++) {
      const next = [];
      for (const w of frontier) {
        for (const { word: nb } of neighbors(w)) {
          if (depth.has(nb)) continue;
          depth.set(nb, d);
          next.push(nb);
          if (d >= diff.par[0] && COMMON_SET.has(nb) && isEndpointOk(nb) &&
              nb.length >= diff.len[0] && nb.length <= diff.len[1] + 1) {
            candidates.push(nb);
          }
        }
      }
      frontier = next;
      if (d >= diff.par[0] && candidates.length >= 25) break;
    }
    if (candidates.length === 0) continue;
    // Prefer a target that feels different: new first letter or new length.
    const fresh = candidates.filter(w => w[0] !== start[0] || w.length !== start.length);
    const target = rngPick(rng, fresh.length ? fresh : candidates);
    const path = bfsPath(start, target, diff.par[1]);
    if (!path) continue;
    const puzzle = { start, target, par: path.length - 1, path, difficulty: difficultyKey };
    if (difficultyKey === 'intern') {
      const friendly = path.slice(1, -1).every(w => COMMON_SET.has(w) && !NAME_LIKE_ENDPOINTS.has(w));
      if (!friendly) { fallback ??= puzzle; continue; }
    }
    return puzzle;
  }
  if (fallback) return fallback;
  // Extremely defensive fallback (should not happen with this dictionary).
  return { start: 'cat', target: 'dog', par: 3, path: ['cat', 'cot', 'cog', 'dog'], difficulty: difficultyKey };
}

// ---- scoring -----------------------------------------------------------------
export function scorePuzzle({ solved, moves, par, secondsLeft = 0, intermediates = [], hintsUsed = 0, difficulty = 'surgeon' }) {
  if (!solved) return { total: 0, grade: '—', parts: { base: 0, efficiency: 0, time: 0, elegance: 0, hints: 0 } };
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.surgeon;
  const base = 1000;
  const efficiency = -60 * Math.max(0, moves - par);
  const time = diff.seconds > 0 ? Math.min(400, 5 * Math.max(0, Math.floor(secondsLeft))) : 0;
  let elegance = 0;
  for (const w of intermediates) {
    if (w.length >= 6) elegance += 15;
    if (!COMMON_SET.has(w)) elegance += 25;
  }
  elegance = Math.min(200, elegance);
  // Hints never cost points — help should not feel like a fine. Instead any
  // hint caps the grade at A: the S stays reserved for unaided surgery.
  const hints = 0;
  const total = Math.max(100, base + efficiency + time + elegance + hints);
  // A flawless run (par, no hints) always earns an S: untimed Intern has no
  // time bonus, so the raw threshold alone would cap perfection at an A.
  const flawless = moves <= par && hintsUsed === 0;
  let grade = (total >= 1100 || flawless) ? 'S' : total >= 900 ? 'A' : total >= 700 ? 'B' : total >= 450 ? 'C' : 'D';
  if (hintsUsed > 0 && grade === 'S') grade = 'A';
  return { total, grade, parts: { base, efficiency, time, elegance, hints } };
}

// Night Shift: score multiplier grows with consecutive solves.
export function streakMultiplier(streak) {
  return 1 + 0.5 * Math.min(Math.max(streak, 0), 4);
}

// ---- v2: daily puzzle, share card, move feedback ------------------------------
// Daily number: whole days since 2026-01-01 (UTC), 1-based. Pure: callers pass
// a YYYY-MM-DD date string so tests and the grader stay deterministic.
export function dailyNumber(dateStr) {
  const ms = Date.parse(dateStr + 'T00:00:00Z') - Date.parse('2026-01-01T00:00:00Z');
  return Math.floor(ms / 86400000) + 1;
}
// Stable seed for a date string (FNV-1a), so everyone gets the same daily.
export function dailySeed(dateStr) {
  let h = 0x811c9dc5;
  for (let i = 0; i < dateStr.length; i++) { h ^= dateStr.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export function dailyPuzzle(dateStr) {
  const rng = makeRng(dailySeed(dateStr));
  const p = generatePuzzle(rng, 'surgeon');
  return { ...p, dailyNumber: dailyNumber(dateStr), date: dateStr };
}

// Letters that produce a real word from `word` at the current focus:
// transplant letters for a selected tile, graft letters for a selected gap.
// Tells the player "these cuts are legal" without saying which is best.
export function viableLetters(word, focus) {
  const out = [];
  for (const c of LETTERS) {
    const w = focus.gap !== null && focus.gap !== undefined
      ? applyOp(word, { type: 'graft', index: focus.gap, letter: c })
      : applyOp(word, { type: 'transplant', index: focus.index, letter: c });
    if (w && WORD_SET.has(w)) out.push(c);
  }
  return out;
}

// How a move changed the BFS distance to target: the game's core feedback.
export function moveMark(distBefore, distAfter) {
  if (distAfter === 0) return 'saved';
  if (distAfter < distBefore) return 'perfect';
  if (distAfter === distBefore) return 'stable';
  return 'detour';
}
const MARK_SQUARE = { perfect: '🟩', saved: '🟩', stable: '🟨', detour: '🟥' };

// Wordle-style share line: one square per move (green = closer, yellow =
// sideways, red = farther), then grade and elegance count.
export function buildShareText({ start, target, moves, par, grade, marks = [], eleganceWords = 0, daily = null, firstPatient = false, streak = 0 }) {
  const tag = daily ? `Daily #${daily}` : firstPatient ? 'Patient #1' : 'Free play';
  const squares = marks.map(m => MARK_SQUARE[m] || '⬜').join('') || '🟩'.repeat(Math.max(1, moves));
  const elegance = eleganceWords > 0 ? ` · 🧬 elegance ×${eleganceWords}` : '';
  const fire = streak >= 2 ? ` · 🔥${streak}` : '';
  return `🩺 SCALPEL ${tag} — ${start.toUpperCase()}→${target.toUpperCase()} in ${moves} (par ${par}) ${squares} · ${grade}${elegance}${fire}`;
}

// Assistance is tiered so mastery still means something: legal-letter
// underlines teach on Intern, then come off; Chief bands the distance meter
// (warm/cold instead of an exact BFS number). Patient #1 is Intern, so the
// first game keeps every assist.
export function assistTier(difficulty) {
  if (difficulty === 'intern') return { underlines: true, exactMeter: true };
  if (difficulty === 'chief') return { underlines: false, exactMeter: false };
  return { underlines: false, exactMeter: true }; // surgeon + daily
}
export function meterLabel(dist, exact) {
  if (dist === 0) return 'PATIENT SAVED!';
  if (dist === 1) return 'ONE CUT FROM SAVED!';
  if (exact) return dist + ' OPS TO SAVED';
  return dist === 2 ? 'WARM — 2 OPS TO SAVED' : dist <= 4 ? 'WARM — KEEP CUTTING' : 'COLD — KEEP CUTTING';
}

// ---- demo bot ----------------------------------------------------------------
// Plays like a decent human: follows a shortest path, with occasional seeded
// detours (then recovers). Used by main.ts for the deterministic demo run.
export function botMove(rng, current, target, previous = null, detourChance = 0.18) {
  if (current === target) return null;
  const path = bfsPath(current, target, 10);
  const optimal = path && path.length > 1 ? path[1] : null;
  if (optimal && rng() >= detourChance) {
    return { word: optimal, op: deriveOp(current, optimal), detour: false };
  }
  const options = neighbors(current).filter(n => n.word !== previous && n.word !== current);
  if (options.length === 0) return optimal ? { word: optimal, op: deriveOp(current, optimal), detour: false } : null;
  const pick = rngPick(rng, options);
  return { word: pick.word, op: pick.op, detour: pick.word !== optimal };
}

// Play one full puzzle with the bot; returns a structured transcript.
export function botPlayPuzzle(rng, puzzle, maxMoves = 40, detourChance = 0.18) {
  const { start, target, par } = puzzle;
  const moves = [];
  let current = start, previous = null;
  while (current !== target && moves.length < maxMoves) {
    const mv = botMove(rng, current, target, previous, detourChance);
    if (!mv) break;
    moves.push({ from: current, to: mv.word, op: mv.op, detour: mv.detour, note: describeOp(mv.op, current, mv.word) });
    previous = current;
    current = mv.word;
  }
  const solved = current === target;
  const intermediates = moves.slice(0, -1).map(m => m.to);
  const score = scorePuzzle({ solved, moves: moves.length, par, intermediates, difficulty: puzzle.difficulty });
  return { start, target, par, solved, moves, score, difficulty: puzzle.difficulty };
}
