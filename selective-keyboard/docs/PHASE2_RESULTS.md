# Phase 2 Results (M1 + M2)

*Generated 2026-11-23. Every number can be reproduced with the commands in the README. Raw reports are in `tests/benchmark/report-*.md` and `tests/e2e/phase2-*.md`.*

## What Phase 2 added

**M1 — data & benchmark**
- **Real data, built from training splits only:**
  - L3Cube-HingLID tweets → a Hinglish lexicon of 11.6k words.
  - Spanish frequency list → 20k words.
  - US SSA + Indian baby names → 8.6k names, with 3.7k more **held out**.
  - Wikipedia common misspellings → 2.6k entries, with 1.1k **held out**.
  - Norvig/Google word pairs → 89.7k pairs.
  - The English dictionary gained proper nouns (days, festivals, places, apps), modern words (wifi, selfie…) and UK/Canadian/Australian spellings: 64k words in total.
- **Benchmark with train / dev / test splits:**
  - Sentences: real code-mixed tweets (HingLID) and real mobile messages (EnronMobile) with held-out names.
  - Spanglish is semi-synthetic (LinCE needs registration).
  - Typos come from a documented noise model: neighbouring key 45%, dropped letter 25%, swap 15%, extra letter 15%. 40% of eligible words get a real human misspelling instead.
- **Two hand-written sets:**
  - **160 development sentences**, used while building.
  - **100 hold-out sentences**, written later and never used for tuning.

**M2 — engine**
- **Logistic-regression model:** 23 interpretable features → **P(typo)**, trained on 15k out-of-vocabulary words.
  - **Dev AUC 0.995**, expected calibration error **0.039**.
  - Thresholds are chosen on dev with a cost-sensitive utility: a wrong change costs twice as much as a missed fix, following Alharbi & Stuerzlinger 2022.
- **Three tiers:**
  - **Autocorrect** when P ≥ 0.70.
  - **Suggest** (soft underline, one tap) when P ≥ 0.40.
  - **Keep** otherwise.
- **Bidirectional context:** the last four words are re-decided as soon as later words are typed, both in the app and in the benchmark pipeline.
- **Context-sensitive candidate ranking:** word-pair statistics plus tuned edit costs. The correct candidate is ranked first **87% → 92.5%** of the time (dev).
- **Common-misspelling knowledge** ("definately" → definitely).
- **Hinglish slip suggestions** ("nahu" → *suggest* "nahi"). These are suggestions only, never automatic changes.
- **Hard protections:** contacts, the user's learned words, and chat slang.
- **Frontend:**
  - A suggestion tier with tap-to-fix.
  - A "re-decided" marker.
  - A probability meter with threshold ticks in **Why?**.
  - A model panel in Settings showing every learned weight.
  - Compare runs the same pipeline as the keyboard.
- **Testing:** 14 unit tests, a browser end-to-end suite (2 corpora × 3 modes + smoke tests of every tab), the offline benchmark with ablation, and a performance script.

## Main result — held-out TEST split (787 sentences, never used for tuning)

| System | Sentences fully correct | Typos fixed (recall) | Precision | **F1** | Intentional words kept | **Words wrongly changed** | Names kept | Hinglish kept | Spanish kept |
|---|---|---|---|---|---|---|---|---|---|
| Autocorrect Off | 12.6% | 0.0% | – | 0.0% | 100% | 0 | 100% | 100% | 100% |
| Standard autocorrect | 2.3% | 91.3% | 15.2% | 26.1% | 16.8% | **4,613** | 17.5% | 16.8% | 18.4% |
| Selective v1 (Phase 1 rules) | 68.7% | 83.6% | 80.0% | 81.8% | 97.4% | 142 | 84.2% | 98.8% | 85.2% |
| **Selective v2 (Phase 2)** | **75.6%** | 83.5% | **89.2%** | **86.3%** | **99.0%** | **57** | **97.5%** | **99.5%** | **93.7%** |

921 typos and 5,546 intentional non-dictionary words.

- **Compared with Standard autocorrect:** Selective v2 cuts wrongly changed words by **98.8%** (4,613 → 57) and still fixes **83.5%** of typos (Standard: 91.3%).
- **Compared with Phase 1:** wrong changes drop by **60%** (142 → 57), names kept rise from 84% to **97.5%**, and F1 improves by +4.5 points.

### Ablation (test split): switch off one feature group at a time

| Removed | F1 | Words wrongly changed | Names kept | Spanish kept |
|---|---|---|---|---|
| — (full model) | 86.3% | 57 | 97.5% | 93.7% |
| edit-distance evidence | 0.0% | 0 | — | — |
| language (corpus lexicons + letter patterns) | 83.4% | **146** | 96.7% | 84.5% |
| capitalization | 86.2% | 59 | 95.8% | 93.7% |
| sentence context | 86.4% | 53 | 96.7% | 94.2% |
| name list | 86.5% | 57 | 97.5% | 93.7% |
| slang list | 86.3% | 57 | 97.5% | 93.7% |

**Reading it honestly:**
- **Edit evidence** is what lets the model correct anything at all.
- **Language evidence** prevents most wrong changes: without it they rise 2.6× (57 → 146), and Spanish protection drops by 9 points.
- **Capitalization** mainly protects names.
- **Sentence context and the name list add little** on this test set. Their information largely overlaps with the corpus lexicons. Context helps more on the hand-written sets: the bidirectional pass raises fully-correct sentences from 94.4% to 95.0% on the 160-sentence development set.

## Hand-written sets (typed into the real app, headless Chrome)

| Set | Mode | Sentences fully correct | Typos fixed | Words wrongly changed | Names / Hinglish / Spanish kept |
|---|---|---|---|---|---|
| 160 development sentences | Off | 63.8% | 0% | 0 | 100 / 100 / 100% |
| | Standard | 20.6% | 90.2% | 370 | 20 / 6 / 4% |
| | Phase 1 baseline | 83.1% | 86.9% | 23 | 95 / 98 / 84% |
| | **Phase 2** | **95.0%** | 86.9% | **0** | **100 / 100 / 100%** |
| 100 hold-out sentences (never tuned on) | Standard | 20.0% | — | 241 | 35% names |
| | **Phase 2** | **95.0%** | — | **2** | **100% names** |

(The browser end-to-end runs reproduce the offline benchmark numbers exactly, which confirms the app and the evaluation use identical logic.)

## Remaining errors (what still goes wrong)

1. **Real-word errors** ("grate" for great, "lte" read as "let"): both are real words. Out of scope for a dictionary-based method; this is where an LLM or a stronger language model would help.
2. **Ambiguous candidates** ("calculater" → calculated, wanted calculator).
3. **Cautious misses:** some phonetic spellings ("prowd", "slepy") get a *suggestion* rather than an automatic correction. This is by design: a missed fix costs less than a wrong change.
4. **Spanish words that look like English typos** ("no inventes" → invented): the Spanish lexicon only covers frequent words.
5. **Informal spellings:** "tonite" is kept rather than changed to "tonight" (arguably intentional).

## Threats to validity

- The typos are **simulated**, from a documented noise model plus real misspellings. The next step is real typing logs from the case-study sessions.
- The Spanglish sentences are **semi-synthetic**. LinCE (registration required) would give real Spanish–English text.
- The hand-written sets were written by the developers. The 100-sentence hold-out set was written after tuning had started, but by the same people.
- The decision threshold reflects an assumed cost ratio (wrong change = 2 × missed fix). It can be changed to match other user preferences.
- Performance: the page loads in about 1.2 s, and a word is processed in a few milliseconds on a laptop. Measure on phones before the study.
