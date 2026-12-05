# SCALPEL — Word Surgery

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Sream2/scalpel-word-surgery/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Sream2/scalpel-word-surgery/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**SCALPEL** is a word-surgery game: your patient is a word, and you operate until it
becomes the target word. Every operation changes **exactly one letter**, and the
patient must remain a real English word after every cut.

**You are playing within two seconds of opening the page.** There is no menu to
read first: Patient #1 is already on the table — CAT → DOG in 3 cuts, with a coach
whispering the ladder and free hints — so your first experience is a win inside
30 seconds. A big meter always shows **how many cuts you are from saved**, every
cut answers instantly (PERFECT CUT / SIDEWAYS / WRONG ALLEY), and a flawless run
earns an S plus a one-line share card you can copy anywhere:

> 🩺 SCALPEL Daily #339 — CAT→DOG in 3 (par 3) 🟩🟩🟩 · S

Come back tomorrow: the **Daily Patient** is the same puzzle for every surgeon
worldwide, seeded by the UTC date, untimed — beat par, copy your squares, keep
your on-device streak alive.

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

- **Instant play, guaranteed first win.** The page opens mid-operation on Patient
  #1 (CAT → DOG), the ladder the lobby demo teaches. A coach line gives the
  first cut, then steps back so the win feels earned; hints are free, and after
  15 idle seconds the Chief pulses the exact tile to cut. Nobody bounces off a
  rules page.
- **Feedback you can feel.** The distance-to-target (computed by BFS after every
  cut) is a big pulsing meter — "ONE CUT FROM SAVED!" — not a log line. Distance-
  reducing cuts chain a **PERFECT CUT ×N** combo with rising-pitch blips and a
  tile flip; sideways and wrong-alley cuts say so in plain words, and undo is
  always free. Saving a patient spikes the EKG and bursts the tiles.
- **No silent dead ends — and training wheels that come off.** On Intern (and
  Patient #1), letters on the QWERTY strip that make a real word from the
  selected tile (or graft gap) are underlined live, so you always see your legal
  cuts without being told which one is best. At Surgeon the underlines come off
  and you play on lexical search plus the meter; on Chief the meter itself bands
  to warm/cold. Assistance teaches, then mastery takes over.
- **Aha moments, not grind.** The rotate shortcut (FORM → FROM in one cut) and the
  graft bridge (ONS → TONS → TONE → STONE) make players feel clever within the
  first minute; the lobby diagrams all four operations as mini-chains.
- **Share and return.** Every win produces a Wordle-style share line — one square
  per cut (🟩 closer, 🟨 sideways, 🟥 farther), grade, par — with one-tap copy.
  The **Daily Patient** (UTC-date-seeded, same for everyone, untimed, with an
  on-device 🔥 streak) gives the tomorrow-reason; patients otherwise ramp
  Intern → Surgeon → Chief as you save them.
- **A real risk/reward dial.** Chase par for the flawless S, or detour through a
  long, beautiful word for elegance points. Hints never cost points — help is not
  a fine — but any hint caps your grade at A, so S stays reserved for unaided
  surgery. Hints point at the exact tile to cut, so a stuck player learns instead
  of quitting.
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
- The meter at the top is your distance-to-saved after every cut: a cut that
  shrinks it is a PERFECT CUT (and builds your combo), one that holds it is
  SIDEWAYS, one that grows it is a WRONG ALLEY. Tiles glowing green already match
  the target in that position, the dashed target tiles fill in as you lock letters
  into place, underlined strip letters make real words from your selected tile or
  gap, and the faint **+** slots between tiles are graft points.

### Scoring

- Base **1000** for a saved patient
- **−60** per move over par
- **+5** per second left on the clock (timed modes, capped +400)
- **Elegance:** +15 per intermediate word of 6+ letters, +25 per rare word
  (outside the common-word pool), capped +200
- **Hints** (the Chief whispers the next word on a shortest path and highlights
  the exact tile or graft point to cut): no point cost, but any hint caps the
  grade at A (free and uncapped on Patient #1)
- Grades: S ≥ 1100 — or any flawless run (par, no hints) · A ≥ 900 · B ≥ 700 · C ≥ 450

### Modes

- **Patient #1 → the ladder** — the game opens on a scripted CAT → DOG; after
  that, Next Patient ramps Intern → Surgeon → Chief as you save patients.
- **Daily Patient** — one UTC-date-seeded puzzle per day, the same for every
  player worldwide, untimed. Numbered (Daily #339 on 2026-12-05) so results are
  comparable and shareable, with an on-device consecutive-day streak.
- **Intern** — 3–4 letters, par 3–4, no timer. Learn the instruments; every step
  of the solution stays on common, everyday words.
- **Surgeon** — 4–5 letters, par 4–6, 2:00 on the clock.
- **Chief** — 5–7 letters, par 5–8, 1:30, no legal-letter underlines and a
  banded (warm/cold) meter: mastery without an oracle.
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
  (instant Patient #1 with coach, distance meter + combo feedback, tiles, graft
  gaps, QWERTY strip with live legal-letter underlines, share card with one-tap
  copy, WebAudio feedback, EKG, and a lobby that diagrams the four operations
  and demos them live). Loads only files inside `game/`; no network requests.
  Works at phone size too. `?shot=play|win|lobby` reaches the screenshot states
  by playing real moves through the same `attempt()` path a player uses.
- `game/game.mjs` — the pure game logic: the four operations (Transplant, Graft,
  Excise, Rotate), move validation, BFS par/puzzle generation, scoring, the
  UTC-date-seeded daily puzzle, tiered-assistance and share-text builders, and a demo
  bot. All randomness is seeded (mulberry32).
- `game/vendor/words.mjs` — generated word data: a 148,663-word validity
  dictionary plus a 4,478-word common pool used for puzzle endpoints. Word lists
  derive from the public dwyl/english-words list and the
  first20hours/google-10000-english common-word list, filtered at build time
  (clean lowercase words; profanity and proper first names removed from endpoints).
- `main.ts` — the make.fun hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the vendored make.fun
  library (`vendor/makefun-game.ts`, unchanged from the kit).
- `serve.ts` — a tiny static server for local play.
- `game.test.mjs` — 17 logic tests (`node --test`), covering the four operations,
  BFS par, difficulty bands, clean endpoints, Intern-friendly paths, scoring
  (including the flawless-S rule), bot determinism, and the daily/share/legal-
  letter builders.
- `screenshots/` — three real renders of the game (one cut from saved with the
  meter and combo live, a flawless save with its share card, and the lobby with
  the four-operation diagram and Daily Patient).

Puzzles are generated by BFS over the word graph: a friendly start word is chosen,
the graph is searched outward, and a target is picked at exactly the difficulty's
par band — so every puzzle is guaranteed solvable at the stated par.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ab7ntqk4&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
