# Correct My Typos, Not My Names — Selective Autocorrection

A phone-style keyboard that decides **per word** whether to autocorrect, suggest, or leave a word alone, instead of one global autocorrect on/off switch. It fixes genuine typing slips while protecting names, Hinglish and Spanglish words, and chat slang.

- **Phase 1:** prototype with hand-written rules.
- **Phase 2 (current):** a model learned from real code-mixed data, a three-tier decision, context on both sides of each word, and a full evaluation suite.

Results are in [`docs/PHASE2_RESULTS.md`](docs/PHASE2_RESULTS.md); the design is in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Run it

```bash
cd selective-keyboard
npm install            # first time only
npm run dev            # serves on your network too
```

- **Laptop:** http://localhost:5173
- **Phone (same Wi-Fi):** the `Network:` URL Vite prints, e.g. `http://192.168.x.x:5173`. The on-screen keyboard does the typing, so the phone's own keyboard never opens.

## Using the app

| Tab | What to do there |
|---|---|
| **Keyboard** | Pick Off / Standard / Selective and type. Tap any word to undo or change it. The decision log on the right shows each word's **P(typo)** and the evidence behind it. |
| **Compare** | One typed sentence processed by all three modes side by side, scored automatically (typos fixed / typos left / words wrongly changed). |
| **Study** | A full within-subjects session: counterbalanced order, typing trials, trust questionnaire, preference. |
| **Results** | Charts, tables, and CSV/JSON export of study sessions. |
| **Settings** | The learned model (every feature's weight), contacts, learned words, and the optional Claude stage. |

**What the underlines mean (Selective mode):**
- **Solid blue:** autocorrected. Tap to undo; the keyboard then learns the word.
- **Dashed amber:** *suggested*. A possible typo that was left as typed; tap to apply the fix or keep the word.
- **Dotted green:** protected (name, Hinglish/Spanish word, slang…).
- **Double underline:** re-decided after you typed the next words.

## Testing

| Command | What it checks | Time |
|---|---|---|
| `npm test` | 14 unit tests (dictionary, features, decisions, pipeline, scoring) | ~3 s |
| `npm run e2e` | Types the 160 sentences in `tests/e2e/sentences.txt` into the **real app** (headless Chrome) in all three modes, scores every word, and clicks through every tab | ~4 min |
| `npm run e2e -- --file=sentences-holdout.txt` | Same, on 100 sentences never used for tuning | ~3 min |
| `npm run e2e -- --headed` | Watch it type | — |
| `npm run bench -- --split=test --ablation` | Offline evaluation on the 774-sentence held-out benchmark, with the ablation study | ~10 min |
| `node scripts/perf.mjs` | Page-load and per-word latency | ~10 s |

Reports are written to `tests/e2e/report.md` and `tests/benchmark/report-<split>.md`.
**Found a sentence that goes wrong?** Add it to the bottom of `tests/e2e/sentences.txt` (`lang | typed => intended`) and it becomes a permanent regression test.

## Rebuilding data and the model

```bash
node scripts/build-dict.cjs                # English dictionary (+ proper nouns, modern words, UK/US spellings)
node scripts/data/build-resources.mjs      # Hinglish/Spanish/name lexicons, misspellings, bigrams (training data only)
node scripts/data/build-benchmark.mjs      # train/dev/test benchmark
node scripts/tune-ranking.mjs              # tune correction ranking on train (~20 min)
npm run train                              # fit the logistic-regression model; thresholds chosen on dev
```

Data sources and licences: [`data/raw/SOURCES.md`](data/raw/SOURCES.md).

## Optional: the Claude sentence-context stage

This is off by default. Put `ANTHROPIC_API_KEY=sk-ant-...` in `selective-keyboard/.env.local` (git-ignored, read only by the local server) and restart `npm run dev`. Uncertain words are then also checked by Claude reading the whole message. Without a key, the keyboard runs fully offline.
