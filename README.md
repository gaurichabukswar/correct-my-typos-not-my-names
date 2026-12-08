# Correct My Typos, Not My Names

**Selective Autocorrection for Names and Code-Mixed Text on Mobile Keyboards**
Gauri Chabukswar · Stony Brook University · HCI course project

Phone autocorrect is a single global switch. When it is on, it "fixes" names and Hinglish/Spanglish words (`Rohan → Roman`, `hai → hair`, `yaar → year`). When it is off, real typos stay. This project builds a phone-style keyboard that makes the **correct-or-protect decision for every word separately**: it fixes genuine slips (`tierd → tired`) and leaves names and code-mixed words alone.

```
Typed:     hey Rohan kal ka plan kya hai yaar, I am so tierd
Standard:  hey Roman kale ma plan kya hair year, I am so tired     ← 5 words wrongly changed
Selective: hey Rohan kal ka plan kya hai yaar, I am so tired       ← 0 wrong changes, typo fixed
```

---

## See it in action

The same Hinglish sentence is typed twice: first with **Standard** autocorrect, which turns `Rohan → Roman`, `hai → hair` and `yaar → year`, then with **Selective** autocorrect, which keeps the name and the Hindi words and still fixes `tierd → tired`. The *Decision log* on the right explains every decision.

<p align="center">
  <img src="screenshots/demo.gif" alt="Demo: the same sentence typed with Standard and Selective autocorrect" width="900">
</p>
<p align="center"><sub>15-second demo · <a href="screenshots/demo.mp4">full-resolution MP4</a></sub></p>

### Off vs. Standard vs. Selective

The phone after typing `hey Rohan kal ka plan kya hai yaar, I am so tierd` in each mode:

| Autocorrect Off | Standard autocorrect | Selective (this project) |
|:---:|:---:|:---:|
| <img src="screenshots/phone-off.png" width="240" alt="Off mode"> | <img src="screenshots/phone-standard.png" width="240" alt="Standard mode"> | <img src="screenshots/phone-selective.png" width="240" alt="Selective mode"> |
| typo `tierd` is left in | 5 intentional words wrongly changed | names and Hinglish kept, typo fixed |

### Keyboard with the per-word decision log

Each unknown word gets a probability of being a typo, P(typo), from a learned model. The panel shows which features pushed the decision each way. Here, `prowd` is close enough to a typo that the keyboard *suggests* `proud` but does not force the change.

<p align="center"><img src="screenshots/keyboard-decision-log.png" alt="Keyboard tab with decision log" width="900"></p>

### Compare tab and the learned model

<table>
<tr>
<td width="62%"><img src="screenshots/compare.png" alt="Side-by-side comparison of the three modes"></td>
<td width="38%"><img src="screenshots/model-weights.png" alt="Learned logistic-regression feature weights"></td>
</tr>
<tr>
<td align="center"><sub>Any sentence, scored in all three modes</sub></td>
<td align="center"><sub>Learned feature weights (blue → typo, green → keep)</sub></td>
</tr>
</table>

---

## Contents

1. [Quick start](#1-quick-start)
2. [Key results](#2-key-results)
3. [Repository layout](#3-repository-layout)
4. [How a word is decided (end-to-end flow)](#4-how-a-word-is-decided-end-to-end-flow)
5. [Source code walkthrough](#5-source-code-walkthrough)
6. [Data, model and build pipeline](#6-data-model-and-build-pipeline)
7. [Testing and evaluation](#7-testing-and-evaluation)
8. [What is included and what is not](#8-what-is-included-and-what-is-not)
9. [Further documentation](#9-further-documentation)

---

## 1. Quick start

Requirements: **Node.js 18+** (developed on Node 22) and npm.

```bash
git clone https://github.com/gaurichabukswar/correct-my-typos-not-my-names.git
cd correct-my-typos-not-my-names/selective-keyboard
npm install
npm run dev
```

Open **http://localhost:5173**. Vite also prints a `Network:` URL that you can open on a phone on the same Wi-Fi. The keyboard is drawn on screen, so the phone's own keyboard never opens.

Everything runs locally in the browser. No server, database or API key is needed.

| Command (inside `selective-keyboard/`) | What it does |
|---|---|
| `npm run dev` | Start the app |
| `npm test` | Unit tests (Vitest, ~3 s) |
| `node scripts/explain.mjs "your sentence"` | Print how every word of a sentence is decided, with its P(typo) and reasons |
| `npm run bench -- --split=test` | Offline benchmark on the held-out test split |
| `npm run e2e` | Type sentences into the real app in headless Chrome (needs Google Chrome installed) |
| `npm run build` | Production build into `dist/` |

---

## 2. Key results

Held-out test split: 787 real sentences, never used for tuning. 921 typos, 5,546 intentional non-dictionary words.

| | Standard autocorrect | Selective (this project) |
|---|---|---|
| Words wrongly changed | 4,613 | **57** |
| Names kept | 17.5% | **97.5%** |
| Hinglish words kept | 16.8% | **99.5%** |
| Typos fixed (recall) | 91.3% | 83.5% |
| Precision | 15.2% | **89.2%** |
| F1 | 26.1% | **86.3%** |

The full tables, the ablation study and the KLM time analysis are in [`selective-keyboard/docs/PHASE2_RESULTS.md`](selective-keyboard/docs/PHASE2_RESULTS.md).

---

## 3. Repository layout

```
.
├── README.md                     ← this file
├── PHASE2_RESEARCH.md            literature review and Phase 2 plan
├── *.pdf                         project title and abstract
├── screenshots/                  app screenshots + demo.gif / demo.mp4 used in this README
└── selective-keyboard/           the prototype (React + Vite)
    ├── index.html                page shell
    ├── vite.config.js            dev server config (+ optional LLM endpoint)
    ├── package.json              dependencies and npm scripts
    │
    ├── src/                      ── the app ─────────────────────────────────
    │   ├── main.jsx              React entry point
    │   ├── App.jsx               top bar and the five tabs
    │   ├── index.css             all styling
    │   │
    │   ├── engine/               ── the decision engine (no React) ─────────
    │   │   ├── dictionary.js     English dictionary, keyboard-aware edit distance, candidate ranking
    │   │   ├── language.js       Hinglish / Spanish / name lexicons, character-trigram language ID
    │   │   ├── features.js       23 interpretable features per unknown word
    │   │   ├── autocorrect.js    the policies: Off, Standard, Selective v1 (rules), Selective v2 (model)
    │   │   ├── pipeline.js       run a whole sentence exactly as the keyboard does
    │   │   └── llm.js            optional LLM sentence-context stage (browser side)
    │   │
    │   ├── useComposer.js        text-composition state machine (keys → words → decisions)
    │   ├── useLexicon.js         contacts + personal learned words (React hook)
    │   ├── useLlmStatus.js       hook: is the optional LLM stage available?
    │   ├── store.js              localStorage persistence
    │   ├── metrics.js            study metrics (WPM, KSPC, error rates, undo count…)
    │   │
    │   ├── components/
    │   │   ├── Phone.jsx         phone frame, message bubbles, underlined words, tap-to-fix menu
    │   │   ├── Keyboard.jsx      on-screen QWERTY keyboard (letters / symbols, shift, caps, backspace repeat)
    │   │   ├── ModeSwitch.jsx    Off / Standard / Selective toggle
    │   │   └── WhyPanel.jsx      "Why?" explanation: P(typo) meter + feature contributions
    │   │
    │   ├── pages/
    │   │   ├── Demo.jsx          "Keyboard" tab: free typing + live decision log
    │   │   ├── Compare.jsx       one sentence through all three modes side by side, auto-scored
    │   │   ├── Study.jsx         within-subjects user study (counterbalanced, trials, questionnaires)
    │   │   ├── Results.jsx       charts / tables of study sessions, CSV + JSON export
    │   │   └── Settings.jsx      model weights, contacts, learned words
    │   │
    │   └── data/
    │       ├── english.json      64k English words with frequencies   (built by scripts/build-dict.cjs)
    │       ├── proper.json       correct casing for proper nouns (Monday, Diwali, WhatsApp…)
    │       ├── lexicons.js       hand-curated seed lists: Hinglish, Spanish, names, slang, demo contacts
    │       ├── sentences.js      study stimulus sets A/B/C, practice sentence, orders, questionnaire
    │       └── gen/              generated by the scripts — do not edit by hand
    │           ├── hinglish.json     11.6k Hinglish words + counts (from L3Cube-HingLID train)
    │           ├── spanish.json      20k Spanish words
    │           ├── names.json        8.6k first names
    │           ├── misspellings.json common misspellings → correct word
    │           ├── bigrams.json      word-pair counts for context ranking
    │           ├── ranking.json      tuned ranking parameters (λ, dropped-letter cost, μ)
    │           └── model.json        learned logistic-regression weights + thresholds
    │
    ├── server/
    │   └── llmPlugin.js          optional dev-server endpoint for the LLM stage (key stays server-side)
    │
    ├── scripts/                  ── Node scripts: data, training, evaluation, diagnostics ──
    │   ├── build-dict.cjs        → src/data/english.json
    │   ├── en_50k.txt, modern-words.txt, proper-nouns.txt   inputs to build-dict
    │   ├── data/build-resources.mjs  → src/data/gen/{hinglish,spanish,names,misspellings,bigrams}.json
    │   ├── data/build-benchmark.mjs  → tests/benchmark/{train,dev,test}.jsonl
    │   ├── tune-ranking.mjs      → src/data/gen/ranking.json
    │   ├── train-model.mjs       → src/data/gen/model.json
    │   ├── benchmark.mjs         offline evaluation of all systems (+ ablation)
    │   ├── e2e.mjs               browser end-to-end test (puppeteer + Chrome)
    │   ├── perf.mjs              page-load and per-word latency
    │   ├── klm.mjs               Keystroke-Level Model time analysis
    │   ├── lib/score.mjs         shared word-level scoring
    │   ├── explain.mjs           explain one sentence word by word
    │   ├── record-demo.mjs       records the README demo video (puppeteer + Chrome)
    │   └── why-word.mjs, test-engine.mjs, margins.mjs, analyze-typos.mjs, offline-eval.mjs   small diagnostics
    │
    ├── data/
    │   ├── raw/                  source corpora (see data/raw/SOURCES.md for licences)
    │   └── splits.json           held-out names / misspellings / Spanish words (never shown to the engine)
    │
    ├── tests/
    │   ├── unit/engine.test.js   Vitest unit tests
    │   ├── benchmark/            train/dev/test .jsonl + generated reports
    │   └── e2e/                  hand-written sentence corpora + generated reports
    │
    └── docs/
        ├── ARCHITECTURE.md       system design
        ├── HOW_IT_WORKS.md       plain-language walkthrough of one sentence
        └── PHASE2_RESULTS.md     evaluation results
```

---

## 4. How a word is decided (end-to-end flow)

```
 key taps ─▶ Keyboard.jsx ─▶ useComposer.js ── space / punctuation ──▶ autocorrect.decide(mode, word, context)
                                   │                                             │
                                   │                                             ▼
                                   │                ┌─────────────────────────────────────────────────┐
                                   │                │ 1. baseChecks: symbol? single letter?           │
                                   │                │    dictionary word? ──────────────▶ KEEP        │
                                   │                │ 2. hard protections: contact / learned word /   │
                                   │                │    chat slang ─────────────────────▶ PROTECT    │
                                   │                │ 3. features.js: 23 features                     │
                                   │                │ 4. logistic regression ─▶ P(typo)               │
                                   │                │ 5. P ≥ 0.70 → CORRECT · P ≥ 0.40 → SUGGEST      │
                                   │                │    otherwise → PROTECT                          │
                                   │                └─────────────────────────────────────────────────┘
                                   ▼
               reviseRecent(): the last 4 words are re-decided now that the words AFTER them are known
                                   ▼
               Phone.jsx draws each word: solid blue = corrected · dashed amber = suggested ·
               dotted green = protected · double underline = re-decided.  Tap a word to undo / keep;
               the keyboard learns it (useLexicon → store.js → localStorage).
```

In **Standard** mode step 2 onwards is replaced by "take the nearest dictionary word". In **Off** mode unknown words are only underlined.

---

## 5. Source code walkthrough

### 5.1 The engine (`src/engine/`)

The engine is plain JavaScript with no React. The app, the scripts and the tests all import the same files, so the benchmark measures exactly the code that runs in the browser.

**`dictionary.js`: what is a word, and what could the user have meant?**
- `isEnglish(w)` and `freqOf(w)` look words up in `english.json`.
- `typoDistance(a, b)` is a keyboard-aware edit distance. A neighbouring-key substitution costs 0.6, a swap 0.6, a doubled letter 0.5 and a dropped letter a tuned cost. Ordinary edits cost 1.
- `corrections(word, n)` generates candidates within the distance budget and ranks them by `log10(frequency) − λ · distance`. A known misspelling (`definately → definitely`) jumps to the top.
- `rankInContext(cands, prev, next)` re-ranks candidates with word-pair (bigram) counts from the words before and after.
- `matchCase()` keeps the user's capitalisation and proper-noun casing.

**`language.js`: is this word Hinglish, Spanish, or a name?**
- `lexiconStrength(w)` returns how strongly a word belongs to the Hinglish or Spanish lexicon (0–1, from corpus frequency).
- `isKnownName(w)` checks the name list.
- `detectLanguage(w)` is a character-trigram language model (English vs Hinglish vs Spanish) trained in the browser from the lexicons. It also recognises words that are in no list (`jaayenge`, `trabajando`).

**`features.js`: describe an unknown word with 23 interpretable features**

| Group | Features |
|---|---|
| edit | close to a dictionary word · no candidate nearby · slip pattern (neighbouring key / swap / missing / extra / double letter) · candidate frequency · several possible fixes · known misspelling · very short word · strong slip of a common word |
| caps | capitalised mid-sentence · capitalised at sentence start · possessive `'s` |
| slang | chat abbreviation (`plz`, `idk`…) |
| name | in the first-name list |
| lang | Hinglish corpus strength · Spanish corpus strength · spelled like Hinglish/Spanish · spelled like English |
| context | code-mixed words **before** · code-mixed words **after** · code-mixed sentence × foreign-looking word · surrounding sentence is English · follows a name cue (`hey`, `with`, `thanks`…) · correction fits the neighbouring words |

`extractFeatures(word, ctx)` returns the feature vector plus a human-readable explanation for each feature. The explanations are what the **Why?** panel shows.

**`autocorrect.js`: the policies**
- `offDecide`: never changes anything; unknown words are only underlined.
- `standardDecide`: the baseline that behaves like a conventional keyboard and replaces any unknown word with its nearest dictionary word.
- `selectiveRulesDecide`: **Selective v1**, the Phase 1 hand-written rules, kept for comparison in the benchmark.
- `selectiveDecide`: **Selective v2**, the main system:
  1. Hard protections (contacts, words the user kept or undid, chat slang) are always respected.
  2. Otherwise `z = bias + Σ weightᵢ · featureᵢ` and `P(typo) = sigmoid(z)`, using the weights in `model.json`.
  3. Three tiers: **correct** (P ≥ 0.70), **suggest** (P ≥ 0.40: the word stays as typed and the fix is one tap away), **protect**.
  4. A likely slip inside a Hinglish word (`nahu → nahi`) is only ever *suggested*, never applied automatically.
- `decide(mode, word, ctx)` is the single entry point used everywhere.

Every decision is an object `{ action, typed, output, p, score, signals[], candidate, suggestion }`. `signals` holds the per-feature contributions that the UI explains.

**`pipeline.js`: `processSentence(mode, text, opts)`** runs a whole sentence left to right exactly as the keyboard does, then a second pass that re-decides each word using the words after it. The Compare page, the benchmark and the model training all use it.

**`llm.js`**: optional. See [section 8](#8-what-is-included-and-what-is-not).

### 5.2 Keyboard state (`useComposer.js`)

`useComposer` is the heart of the UI. It keeps a list of **tokens** (`typed`, `display`, `status`, `decision`, separator) plus the word currently being typed.
- **Key handling**: letters, backspace (which can reopen the previous word), auto-shift at sentence start, caps lock, and optional simulated typing noise for demos.
- **`commit(sep)`**: on space or punctuation, calls `decide()` for the active mode, stores the result and logs a `commit` event.
- **`reviseRecent()`**: bidirectional context. After each new word, the previous four words are re-decided with the words now known to follow them. Words the user touched, contacts and learned words are never revised.
- **`applyToken()`**: tap-to-fix. The user can undo a correction, apply a suggestion, choose an alternative or keep a word. Undo and keep teach the keyboard the word (`onLearn`).
- **`send()`**: finalises the message and emits the event log that `metrics.js` turns into study measures.

### 5.3 UI (`components/`, `pages/`)

| Tab | File | Purpose |
|---|---|---|
| Keyboard | `pages/Demo.jsx` | Free typing in any mode. On the right is a live decision log with the **Why?** panel for every word. |
| Compare | `pages/Compare.jsx` | One typed sentence (plus the intended version) through Off / Standard / Selective, scored automatically: typos fixed, typos left, words wrongly changed. |
| Study | `pages/Study.jsx` | A full within-subjects session. Mode order is counterbalanced (6 orders), sentence sets rotate (A/B/C), the condition names can be blind, and there are practice trials, a trust questionnaire after each condition and a final preference question. |
| Results | `pages/Results.jsx` | Per-condition means, charts and per-participant tables. Export as CSV/JSON, import, delete. |
| Settings | `pages/Settings.jsx` | Every learned feature weight, the thresholds, contacts (editable) and the personal word history. |

Shared components: `Phone.jsx` (phone frame, message bubbles, coloured underlines, tap menu), `Keyboard.jsx` (on-screen QWERTY), `ModeSwitch.jsx` and `WhyPanel.jsx`.

### 5.4 Persistence and metrics

- `store.js` saves contacts, the personal lexicon and study sessions to **localStorage** (keys `sak.*`). Nothing leaves the browser.
- `useLexicon.js` exposes contacts and learned words to the whole app. The Study tab uses a fresh, non-persistent lexicon for each participant.
- `metrics.js` computes time, WPM, backspaces, undo taps, manual fixes, keystrokes per character, wrong and helpful autocorrections, uncorrected word errors and character error rate from the event log of each trial.

---

## 6. Data, model and build pipeline

The generated files are committed, so **none of these steps are needed to run the app**. They show how the data was produced and how to reproduce it.

```
data/raw/*  ──build-resources──▶  src/data/gen/{hinglish,spanish,names,misspellings,bigrams}.json
                                  data/splits.json   (held-out names / misspellings / Spanish words)
scripts/en_50k.txt + wordlist-english ──build-dict──▶  src/data/english.json
data/raw/hinglid + enron + names ──build-benchmark──▶  tests/benchmark/{train,dev,test}.jsonl
train.jsonl ──tune-ranking──▶ ranking.json   ──train-model (thresholds on dev)──▶  model.json
```

```bash
cd selective-keyboard
node scripts/build-dict.cjs                # English dictionary
node scripts/data/build-resources.mjs      # lexicons, misspellings, bigrams (training data only)
node scripts/data/build-benchmark.mjs      # benchmark splits
node scripts/tune-ranking.mjs              # candidate-ranking parameters (~20 min)
npm run train                              # logistic regression → model.json
```

- **Sources**: L3Cube-HingLID (Hinglish tweets), FrequencyWords/OpenSubtitles (Spanish), US SSA and Indian name lists, EnronMobile sentences, Wikipedia common misspellings and Norvig's word-pair counts. Licences are listed in [`selective-keyboard/data/raw/SOURCES.md`](selective-keyboard/data/raw/SOURCES.md).
- **Benchmark typos** come from a documented noise model: neighbouring key 45%, dropped letter 25%, swap 15% and extra letter 15%. 40% of eligible words get a real human misspelling instead.
- **Model**: L2-regularised logistic regression trained on about 15k out-of-vocabulary words from the train split. Thresholds are chosen on dev with a cost-sensitive utility in which a wrong change costs twice as much as a missed fix. Dev AUC is 0.995 and the expected calibration error is 0.039.
- **Hygiene**: lexicons and the model use train data only, dev is used only for thresholds, and test is reported but never tuned on. Held-out names and misspellings never appear in the engine's lists.

---

## 7. Testing and evaluation

| Command | What it checks | Output |
|---|---|---|
| `npm test` | 15 unit tests: dictionary, slip patterns, hard protections, decisions per mode, pipeline, scoring, safety | console |
| `npm run bench -- --split=dev\|test\|handmade\|holdout` | Offline evaluation of Off, Standard, Selective v1 and Selective v2 | `tests/benchmark/report-<split>.md` |
| `npm run bench -- --split=test --ablation` | The same, with each feature group switched off in turn | same report |
| `npm run e2e` | Types the 160 sentences of `tests/e2e/sentences.txt` into the **real app** in headless Chrome, in all three modes, scores every word, and clicks through every tab | `tests/e2e/report.md` |
| `npm run e2e -- --file=sentences-holdout.txt` | Same, on 100 sentences never used for tuning | `tests/e2e/report.md` |
| `node scripts/perf.mjs` | Page-load time and per-word decision latency | console |
| `node scripts/klm.mjs` | Keystroke-Level Model estimate of the time saved or lost per mode | console |

To add a regression test, append a line `lang | typed => intended` to `tests/e2e/sentences.txt`.

---

## 8. What is included and what is not

**Included**
- A working web prototype of the keyboard with three modes, explanations, tap-to-fix and on-device learning.
- A learned, interpretable decision model with its training code and data.
- A reproducible benchmark (train/dev/test), an ablation study, unit tests, a browser end-to-end suite, performance checks and a KLM analysis.
- A built-in user-study mode with data export.

**Not included / limitations**
- **It is a web prototype, not an installable Android/iOS keyboard.** It runs in the browser (including phone browsers) and uses its own on-screen keyboard.
- **Spanglish evaluation is semi-synthetic.** The real LinCE Spanish–English corpus requires registration, so it is not in the repo. If you place it in `data/raw/lince/`, it can be used for a real held-out test.
- **No collected user-study data is in the repository.** The Study tab stores sessions in the browser's localStorage; export them from the Results tab.
- **Optional LLM sentence-context stage.** `server/llmPlugin.js` and `src/engine/llm.js` can send uncertain words to a hosted language model for a second opinion, using the whole message. It is **off by default** and only turns on when `ANTHROPIC_API_KEY=...` is set in `selective-keyboard/.env.local`, which is git-ignored and read only by the local dev server. All results above were measured **without** it.
- **English only** for the base dictionary: Hindi is supported in romanised form (Hinglish) only, and there are no diacritics.
- The `dist/` build output and `node_modules/` are not committed. Run `npm install` and `npm run build` to produce them.

---

## 9. Further documentation

| Document | What's in it |
|---|---|
| [`selective-keyboard/README.md`](selective-keyboard/README.md) | Using the app: tabs, underline meanings, test commands |
| [`selective-keyboard/docs/HOW_IT_WORKS.md`](selective-keyboard/docs/HOW_IT_WORKS.md) | Plain-language walkthrough of one sentence, with the real model output |
| [`selective-keyboard/docs/ARCHITECTURE.md`](selective-keyboard/docs/ARCHITECTURE.md) | System design and evaluation hygiene |
| [`selective-keyboard/docs/PHASE2_RESULTS.md`](selective-keyboard/docs/PHASE2_RESULTS.md) | All results: main table, ablation, per-language, KLM |
| [`PHASE2_RESEARCH.md`](PHASE2_RESEARCH.md) | Literature review and design rationale |
| [`selective-keyboard/data/raw/SOURCES.md`](selective-keyboard/data/raw/SOURCES.md) | Data sources and licences |
