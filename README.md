# SCALPEL — Word Surgery

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Sream2/scalpel-word-surgery/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Sream2/scalpel-word-surgery/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**SCALPEL** is a word-surgery game: your patient is a word, and you operate until it
becomes the target word. Every operation changes **exactly one letter**, and the
patient must remain a real English word after every cut. Reach the target in as few
moves as you can — the chart shows **par**, the fewest moves a perfect surgeon needs.

## Run it

Play in the browser (fully offline, no build step):

```sh
node serve.ts              # serves game/ at http://localhost:8080
```

make.fun hand-in (copies `game/` + `screenshots/` to the output dir and writes
`dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Logic tests:

```sh
node --test
```

## The wordplay twist

Classic word ladders (Carroll's "Doublets") only let you change one letter at a time.
SCALPEL gives you a full surgical tray — four operations, each costing one move:

| Operation | What it does | Example |
|---|---|---|
| **Transplant** | change one letter | CAT → BAT |
| **Graft** | insert one letter | CAT → CATS |
| **Excise** | delete one letter | CATS → CAT |
| **Rotate** | swap two adjacent letters | FORM → FROM |

The extra operations change the strategy completely: a graft can bridge two words
that no same-length ladder connects, an excise can shorten your way out of a dead
end, and a single rotate can finish a puzzle that looks three moves away. Par is
computed by breadth-first search over the real word graph, so "fewest moves" is
always honest — and the scoring adds an **elegance bonus** for long or rare
intermediate words, which creates a real tension: the shortest path is not always
the highest-scoring one. A detour through a beautiful word can out-score a sterile
perfect run.

## Why it plays well

- **Aha moments, not grind.** The rotate shortcut (FORM → FROM in one cut) and the
  graft bridge (ONS → TONS → TONE → STONE) make players feel clever within the
  first minute; the start screen even demos both live.
- **Readable feedback every move.** Tiles glow green where they already match the
  target, the dashed target tiles fill in as letters lock into place, and the
  operation log reports the exact distance-to-target after every cut — you always
  know whether a move helped. Loop back to a word you've already visited and the
  game tells you.
- **A real risk/reward dial.** Chase par for the flawless S, or detour through a
  rare, beautiful word for elegance points. Hints cost points but point at the
  exact tile to cut, so a stuck player learns instead of quitting.
- **Fair difficulty.** Intern puzzles are generated so every step stays on common,
  everyday words; Chief lets the dictionary get exotic. Puzzle endpoints are
  filtered to clean words (no names, no abbreviations like "xxx" or "ctrl").
- **A replay loop.** Night Shift — 45 seconds per patient, three strikes, a streak
  multiplier up to ×3, difficulty ramping as you save patients — turns a puzzle
  into a score-attack habit.

## Rules

- You are given a **start word** and a **target word** (both common English words).
- Each move is one operation (above). The result must be a real word in the
  embedded dictionary (148,663 words, 3–8 letters) or the operation is rejected.
- **Win** by turning the current word into the target. **Lose** when the timer runs
  out (timed modes) or you call flatline.
- Tiles glowing green already match the target in that position — your readable
  feedback for how close the patient is. The dashed target tiles fill in as you
  lock letters into place, and the faint **+** slots between tiles are graft points.

### Scoring

- Base **1000** for a saved patient
- **−60** per move over par
- **+5** per second left on the clock (timed modes, capped +400)
- **Elegance:** +15 per intermediate word of 6+ letters, +25 per rare word
  (outside the common-word pool), capped +200
- **Hints** (the Chief whispers the next word on a shortest path and highlights
  the exact tile or graft point to cut): −75, Chief mode −150
- Grades: S ≥ 1100 — or any flawless run (par, no hints) · A ≥ 900 · B ≥ 700 · C ≥ 450

### Modes

- **Intern** — 3–4 letters, par 3–4, no timer. Learn the instruments; every step
  of the solution stays on common, everyday words.
- **Surgeon** — 4–5 letters, par 4–6, 2:00 on the clock.
- **Chief** — 5–7 letters, par 5–8, 1:30, hints cost double.
- **Night Shift** — the replay loop: 3 minutes total, 45 seconds per patient,
  difficulty ramps as you save patients, 3 strikes ends the shift, and a streak
  multiplier (up to ×3) rewards consecutive saves.

## Controls

- **Click a tile** to select it, then **click a letter** on the QWERTY strip (or
  type it) to transplant.
- **Click a + gap** between tiles (or an end), then a letter, to graft there.
  `Shift`+letter grafts before the selected tile.
- **Excise** button or `⌫`/`Delete` removes the selected tile.
- **Rotate** button or `Space` swaps the selected tile with its right neighbour.
- `←`/`→` move the selection. **Undo** reverses the last operation. **Hint** asks
  the Chief. **Flatline** gives up (a strike on Night Shift).

## How it's built

- `game/index.html` — the game page: layout, styling and the interactive UI
  (tiles, graft gaps, QWERTY letter strip, operation log, WebAudio feedback,
  EKG, and a live start-screen demo that plays two operations on a loop).
  Loads only files inside `game/`; no network requests. Works at phone size too.
- `game/game.mjs` — the pure game logic: the four operations (Transplant, Graft,
  Excise, Rotate), move validation, BFS par/puzzle generation, scoring, and a
  demo bot. All randomness is seeded (mulberry32).
- `game/vendor/words.mjs` — generated word data: a 148,663-word validity
  dictionary plus a 4,478-word common pool used for puzzle endpoints. Word lists
  derive from the public dwyl/english-words list and the
  first20hours/google-10000-english common-word list, filtered at build time
  (clean lowercase words; profanity and proper first names removed from endpoints).
- `main.ts` — the make.fun hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the vendored make.fun
  library (`vendor/makefun-game.ts`, unchanged from the kit).
- `serve.ts` — a tiny static server for local play.
- `game.test.mjs` — 13 logic tests (`node --test`), covering the four operations,
  BFS par, difficulty bands, clean endpoints, Intern-friendly paths, scoring
  (including the flawless-S rule) and bot determinism.
- `screenshots/` — three real renders of the game (start screen with the live
  demo, a round in progress, a saved patient).

Puzzles are generated by BFS over the word graph: a friendly start word is chosen,
the graph is searched outward, and a target is picked at exactly the difficulty's
par band — so every puzzle is guaranteed solvable at the stated par.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ab7ntqk4&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
