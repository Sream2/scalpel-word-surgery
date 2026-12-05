// game.test.mjs — logic tests for SCALPEL. Run: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  makeRng, applyOp, deriveOp, validateMove, neighbors, isWord,
  bfsPath, parOf, generatePuzzle, scorePuzzle, streakMultiplier,
  botPlayPuzzle, DIFFICULTIES, COMMON_SET, isEndpointOk, NAME_LIKE_ENDPOINTS,
  dailyNumber, dailySeed, dailyPuzzle, viableLetters, moveMark, buildShareText,
  assistTier, meterLabel,
} from './game/game.mjs';

test('applyOp performs each surgical operation', () => {
  assert.equal(applyOp('cat', { type: 'transplant', index: 0, letter: 'b' }), 'bat');
  assert.equal(applyOp('cat', { type: 'graft', index: 3, letter: 's' }), 'cats');
  assert.equal(applyOp('cats', { type: 'excise', index: 3 }), 'cat');
  assert.equal(applyOp('form', { type: 'rotate', index: 1 }), 'from');
  // structural rejections
  assert.equal(applyOp('cat', { type: 'transplant', index: 0, letter: 'c' }), null); // no-op
  assert.equal(applyOp('cat', { type: 'excise', index: 0 }), null);                  // min length
  assert.equal(applyOp('cat', { type: 'rotate', index: 2 }), null);                  // out of range
  assert.equal(applyOp('aa', { type: 'rotate', index: 0 }), null);                   // same letters
});

test('deriveOp identifies exactly-one-op moves', () => {
  assert.deepEqual(deriveOp('cat', 'bat'), { type: 'transplant', index: 0, letter: 'b' });
  assert.deepEqual(deriveOp('cat', 'cats'), { type: 'graft', index: 3, letter: 's' });
  assert.deepEqual(deriveOp('cats', 'cat'), { type: 'excise', index: 3 });
  assert.deepEqual(deriveOp('form', 'from'), { type: 'rotate', index: 1 });
  assert.equal(deriveOp('cat', 'cat'), null);       // no move
  assert.equal(deriveOp('cat', 'dog'), null);       // three ops
  assert.equal(deriveOp('cat', 'dogs'), null);      // too far
  assert.equal(deriveOp('cat', 'tac'), null);       // reversal, not one adjacent swap
  assert.deepEqual(deriveOp('cat', 'act'), { type: 'rotate', index: 0 }); // swap c↔a
});

test('validateMove accepts real words one op away, rejects the rest', () => {
  assert.equal(validateMove('cat', 'bat').ok, true);
  assert.equal(validateMove('cat', 'cog').ok, false);          // two ops
  assert.equal(validateMove('cat', 'czt').ok, false);          // not a word
  assert.equal(validateMove('cat', 'cat').ok, false);          // no-op
  assert.equal(validateMove('cat', 'CAT').ok, false);          // case
  assert.equal(validateMove('cat', 'cats').ok, true);          // graft to plural
});

test('every neighbor is a real word exactly one op away', () => {
  for (const w of ['cat', 'word', 'surgery', 'play']) {
    const ns = neighbors(w);
    assert.ok(ns.length > 0, `${w} should have neighbors`);
    for (const n of ns) {
      assert.ok(isWord(n.word), `${n.word} must be in dictionary`);
      assert.ok(deriveOp(w, n.word), `${w} -> ${n.word} must be one op`);
    }
  }
});

test('BFS finds the classic cat→dog ladder in 3', () => {
  const path = bfsPath('cat', 'dog');
  assert.ok(path);
  assert.equal(path.length - 1, 3);
  assert.equal(path[0], 'cat');
  assert.equal(path[path.length - 1], 'dog');
  for (let i = 1; i < path.length; i++) assert.ok(validateMove(path[i - 1], path[i]).ok);
  assert.equal(parOf('cat', 'dog'), 3);
  assert.equal(parOf('cat', 'cat'), 0);
});

test('rotate gives form→from a par of 1', () => {
  assert.equal(parOf('form', 'from'), 1);
});

test('generatePuzzle respects difficulty bands and yields valid paths', () => {
  for (const key of Object.keys(DIFFICULTIES)) {
    const rng = makeRng(12345);
    for (let i = 0; i < 5; i++) {
      const p = generatePuzzle(rng, key);
      const diff = DIFFICULTIES[key];
      assert.notEqual(p.start, p.target);
      assert.ok(COMMON_SET.has(p.start), `${p.start} should be common`);
      assert.ok(COMMON_SET.has(p.target), `${p.target} should be common`);
      assert.ok(p.par >= diff.par[0] && p.par <= diff.par[1], `par ${p.par} in band for ${key}`);
      assert.equal(p.path.length - 1, p.par);
      for (let j = 1; j < p.path.length; j++) {
        assert.ok(validateMove(p.path[j - 1], p.path[j]).ok, `step ${p.path[j - 1]}->${p.path[j]}`);
      }
    }
  }
});

test('scoring rewards par play, punishes detours and hints, caps elegance', () => {
  const perfect = scorePuzzle({ solved: true, moves: 4, par: 4, difficulty: 'intern' });
  assert.equal(perfect.total, 1000);
  assert.equal(perfect.grade, 'S'); // flawless (par, no hints) always earns S
  const hintedPerfect = scorePuzzle({ solved: true, moves: 4, par: 4, hintsUsed: 1, difficulty: 'intern' });
  assert.equal(hintedPerfect.total, 1000); // hints cost no points…
  assert.equal(hintedPerfect.grade, 'A'); // …but cap the grade below S
  const sloppy = scorePuzzle({ solved: true, moves: 9, par: 4, hintsUsed: 2, difficulty: 'intern' });
  assert.equal(sloppy.total, 1000 - 300);
  const hintedRich = scorePuzzle({ solved: true, moves: 4, par: 4, secondsLeft: 80, hintsUsed: 1, difficulty: 'surgeon' });
  assert.ok(hintedRich.total >= 1100);
  assert.equal(hintedRich.grade, 'A'); // even a rich hinted run cannot take S
  const fancy = scorePuzzle({ solved: true, moves: 5, par: 5, intermediates: ['surgery', 'zyzzyva', 'longword'], difficulty: 'intern' });
  assert.ok(fancy.parts.elegance <= 200);
  const failed = scorePuzzle({ solved: false, moves: 3, par: 4 });
  assert.equal(failed.total, 0);
  const timed = scorePuzzle({ solved: true, moves: 4, par: 4, secondsLeft: 60, difficulty: 'surgeon' });
  assert.equal(timed.parts.time, 300);
});

test('puzzle endpoints are clean words, never names or abbreviations', () => {
  assert.equal(isEndpointOk('joe'), false);
  assert.equal(isEndpointOk('xxx'), false);
  assert.equal(isEndpointOk('ctrl'), false);
  assert.equal(isEndpointOk('cat'), true);
  assert.equal(isEndpointOk('sky'), true); // vowelless but a real word
  for (const key of Object.keys(DIFFICULTIES)) {
    const rng = makeRng(4242);
    for (let i = 0; i < 8; i++) {
      const p = generatePuzzle(rng, key);
      assert.ok(isEndpointOk(p.start), `${p.start} should be a clean endpoint`);
      assert.ok(isEndpointOk(p.target), `${p.target} should be a clean endpoint`);
    }
  }
});

test('intern puzzles stay on common, non-name-like intermediate words', () => {
  const rng = makeRng(20261204);
  for (let i = 0; i < 10; i++) {
    const p = generatePuzzle(rng, 'intern');
    for (const w of p.path.slice(1, -1)) {
      assert.ok(COMMON_SET.has(w), `intern intermediate ${w} should be common (${p.path.join('>')})`);
      assert.ok(!NAME_LIKE_ENDPOINTS.has(w), `intern intermediate ${w} should not be name-like`);
    }
  }
});

test('streak multiplier grows and caps', () => {
  assert.equal(streakMultiplier(0), 1);
  assert.equal(streakMultiplier(2), 2);
  assert.equal(streakMultiplier(99), 3);
});

test('bot solves generated puzzles and is deterministic per seed', () => {
  const run = () => {
    const rng = makeRng(777);
    const p = generatePuzzle(rng, 'surgeon');
    return botPlayPuzzle(rng, p);
  };
  const a = run(), b = run();
  assert.deepEqual(a, b);
  assert.equal(a.solved, true);
  assert.ok(a.moves.length >= a.par);
  for (const m of a.moves) assert.ok(validateMove(m.from, m.to).ok);
});

test('v2 daily puzzle is date-seeded, stable and solvable at par', () => {
  assert.equal(dailyNumber('2026-01-01'), 1);
  assert.equal(dailyNumber('2026-12-05'), 339);
  assert.equal(dailySeed('2026-12-05'), dailySeed('2026-12-05'));
  assert.notEqual(dailySeed('2026-12-05'), dailySeed('2026-12-06'));
  const a = dailyPuzzle('2026-12-05'), b = dailyPuzzle('2026-12-05');
  assert.deepEqual(a, b); // same day, same patient for everyone
  assert.equal(a.dailyNumber, 339);
  assert.equal(a.path.length - 1, a.par);
  for (let j = 1; j < a.path.length; j++) assert.ok(validateMove(a.path[j - 1], a.path[j]).ok);
});

test('v2 viableLetters lists exactly the legal cuts at the focus', () => {
  const mid = viableLetters('cat', { index: 1 }); // c?t: cot, cut, cat(no-op excluded)
  assert.ok(mid.includes('o') && mid.includes('u'));
  assert.ok(!mid.includes('a')); // no-op transplant is not a move
  for (const c of mid) assert.ok(isWord('c' + c + 't'));
  const grafts = viableLetters('cat', { gap: 3 }); // cat?: cats
  assert.ok(grafts.includes('s'));
  for (const c of grafts) assert.ok(isWord('cat' + c));
  assert.deepEqual(viableLetters('cat', { index: 1 }), mid); // deterministic
});

test('v2 moveMark and share text encode the run', () => {
  assert.equal(moveMark(3, 2), 'perfect');
  assert.equal(moveMark(3, 3), 'stable');
  assert.equal(moveMark(3, 4), 'detour');
  assert.equal(moveMark(1, 0), 'saved');
  const s = buildShareText({ start: 'cat', target: 'dog', moves: 3, par: 3, grade: 'S',
    marks: ['perfect', 'perfect', 'saved'], daily: 339 });
  assert.equal(s, '🩺 SCALPEL Daily #339 — CAT→DOG in 3 (par 3) 🟩🟩🟩 · S');
  const s2 = buildShareText({ start: 'form', target: 'from', moves: 2, par: 1, grade: 'A',
    marks: ['detour', 'saved'], eleganceWords: 1, firstPatient: true });
  assert.ok(s2.includes('Patient #1') && s2.includes('🟥🟩') && s2.includes('elegance ×1'));
});

test('v2 assistance tiers and banded meter protect mastery', () => {
  assert.deepEqual(assistTier('intern'), { underlines: true, exactMeter: true });
  assert.deepEqual(assistTier('surgeon'), { underlines: false, exactMeter: true });
  assert.deepEqual(assistTier('chief'), { underlines: false, exactMeter: false });
  assert.equal(meterLabel(3, true), '3 OPS TO SAVED');
  assert.equal(meterLabel(1, false), 'ONE CUT FROM SAVED!');
  assert.equal(meterLabel(3, false), 'WARM — KEEP CUTTING');
  assert.equal(meterLabel(6, false), 'COLD — KEEP CUTTING');
  const s = buildShareText({ start: 'cat', target: 'dog', moves: 3, par: 3, grade: 'S',
    marks: ['perfect', 'perfect', 'saved'], daily: 340, streak: 4 });
  assert.ok(s.endsWith('· S · 🔥4'));
});

test('bot recovers from detours on hard puzzles', () => {
  const rng = makeRng(20261204);
  for (let i = 0; i < 3; i++) {
    const p = generatePuzzle(rng, 'chief');
    const result = botPlayPuzzle(rng, p, 60);
    assert.equal(result.solved, true, `${p.start} -> ${p.target}`);
  }
});
