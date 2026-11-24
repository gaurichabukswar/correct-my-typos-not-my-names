# Architecture (Phase 2)

```
                ┌──────────────────────── Browser (React + Vite) ────────────────────────┐
 keystrokes ──▶ │ Keyboard.jsx ─▶ useComposer.js ──commit word──▶ engine/autocorrect.decide │
 (touch or      │                     │   ▲                         │                      │
  laptop keys)  │                     │   └── bidirectional re-decision of the last 4 words │
                │                     ▼                                                   │
                │   Phone.jsx (tokens: corrected / suggested / protected / revised)       │
                │   WhyPanel.jsx (P(typo), thresholds, per-feature contributions)         │
                │   Pages: Keyboard · Compare · Study · Results · Settings                │
                └─────────────────────────────────────────────────────────────────────────┘
                                 │ optional (only with an API key)
                                 ▼
                server/llmPlugin.js  ──▶ Claude "sentence-context stage" for uncertain words
```

## Engine (`src/engine/`)

| File | Responsibility |
|---|---|
| `dictionary.js` | 61.8k-word English dictionary with frequencies (SCOWL ≤ 50 + OpenSubtitles + 350 proper nouns). Keyboard-aware edit distance (neighbouring key 0.6, swap 0.6, doubled letter 0.5, dropped letter *tuned*). Candidate generation, ranking `log10(freq) − λ·distance`, common-misspelling lookup, word-pair (bigram) context re-ranking. |
| `language.js` | Lexicons: Hinglish (11.6k words learned from L3Cube-HingLID **train** tweets), Spanish (20k), names (8.6k: US SSA + Indian lists). Interpolated character-trigram language models (English / Hinglish / Spanish). |
| `features.js` | 23 interpretable features per out-of-vocabulary word: edit evidence, slip pattern, known misspelling, candidate frequency, ambiguity, capitalization, possessive, slang, name list, Hinglish/Spanish corpus strength, letter-pattern language, code-mix context **before and after** the word, context fit of the correction, name cues. |
| `autocorrect.js` | Policies: **Off**, **Standard** (nearest dictionary word), **Selective v1** (Phase 1 hand rules, kept for comparison), **Selective v2** = logistic regression over the features → `P(typo)` → three tiers: autocorrect / suggest / keep. Contacts and the user's learned words are hard protections. |
| `pipeline.js` | Runs a whole sentence exactly as the keyboard does (left-to-right, then a bidirectional second pass). Shared by the Compare page, benchmark and training. |
| `llm.js` | Optional Claude stage (off unless the server has an API key). |

## Data & model building (`scripts/`)

| Command | What it does |
|---|---|
| `node scripts/build-dict.cjs` | English dictionary + proper nouns |
| `node scripts/data/build-resources.mjs` | Hinglish / Spanish / name lexicons, misspellings, bigrams — **training data only**; writes held-out lists to `data/splits.json` |
| `node scripts/data/build-benchmark.mjs` | `tests/benchmark/{train,dev,test}.jsonl` from real sentences + documented noise model |
| `node scripts/tune-ranking.mjs` | Grid-search λ, dropped-letter cost and context weight on **train** |
| `npm run train` | Fit logistic regression on **train**, choose thresholds on **dev** (cost-sensitive), report AUC + calibration |
| `npm run bench -- --split=dev\|test\|handmade\|holdout [--ablation]` | Offline evaluation of all systems |
| `npm run e2e [-- --file=sentences-holdout.txt]` | Types every sentence into the real app in headless Chrome, all modes, plus smoke tests of every tab |
| `npm test` | Unit tests (Vitest) |
| `node scripts/perf.mjs` | Page-load and per-word latency |

## Evaluation hygiene

- Lexicons and the model are built from **train** splits only. Dev is used for thresholds; **test is reported, never tuned on**.
- Held-out names (3.7k) and held-out misspellings (1.1k) never appear in the engine's lists.
- `tests/e2e/sentences.txt` (160) was used while developing; `tests/e2e/sentences-holdout.txt` (100) was written later and never used for tuning.
- Known limitation: the Spanglish benchmark is semi-synthetic (LinCE needs registration).
