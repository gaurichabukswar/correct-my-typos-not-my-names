# How the project works (simple explanation)

## In one sentence
A phone keyboard that decides **for each word** whether it is a mistake (fix it) or something you meant (leave it alone), instead of one global autocorrect on/off switch.

## The big picture

```
┌──────────────┐   space    ┌───────────────────────┐    ┌──────────────────────┐    ┌──────────────────┐
│ You type a   │ ─────────▶ │ 1. Is it a dictionary │ no │ 2. Collect 23 clues  │ ─▶ │ 3. Model turns   │
│ word         │            │    word?              │ ─▶ │  (typo? name?        │    │ clues into one   │
└──────────────┘            └───────────┬───────────┘    │   Hinglish? context?)│    │ number: P(typo)  │
                                        │ yes            └──────────────────────┘    └────────┬─────────┘
                                        ▼                                                     ▼
                                 keep it as is                         ┌───────────────────────────────────┐
                                                                       │ 4. Decide                         │
                                                                       │  P ≥ 70%   → AUTOCORRECT  (blue)  │
                                                                       │  40–70%    → SUGGEST only (amber) │
                                                                       │  P < 40%   → KEEP as typed (green)│
                                                                       └─────────────────┬─────────────────┘
                                                                                         ▼
                                                    5. After the next words, re-check the last few words
                                                    6. You can tap any word: undo / keep → it learns
```

## Real example (actual output of the keyboard)

Typed: `hey Rohan kal ka plan kya hai yaar, I am so tierd`

| Word | Standard autocorrect | Ours | P(typo) | Main reasons (real model output) |
|---|---|---|---|---|
| hey, plan, am, so, I | kept | kept | — | dictionary words: nothing to decide |
| **Rohan** | ❌ Roman | ✅ kept | 1% | known first name · capital letter · Hinglish sentence |
| **kal** | ❌ kale | ✅ kept | 5% | seen in real Hinglish messages (−2.4) · sentence is code-mixed (−1.3) |
| **ka** | ❌ ma | ✅ kept | 1% | very common Hinglish word (−3.7) · code-mixed sentence (−2.0) |
| **kya** | kept | ✅ kept | 0% | Hinglish word (−3.4) · no English word nearby |
| **hai** | ❌ hair | ✅ kept | 1% | very common Hinglish word (−4.0) · code-mixed sentence (−1.4) |
| **yaar** | ❌ year | ✅ kept | 6% | Hinglish word (−2.4) · code-mixed sentence (−1.2) |
| **tierd** | ✅ tired | ✅ **tired** | **82%** | swapped-letters slip (+1.9) · 1 edit from "tired" (+0.9) · common word (+0.5) |

**Result:** Standard: `hey Roman kale ma plan kya hair year, I am so tired` (5 wrong changes)
Ours: `hey Rohan kal ka plan kya hai yaar, I am so tired` (0 wrong changes, typo fixed)

Reproduce: `node scripts/explain.mjs "hey Rohan kal ka plan kya hai yaar, I am so tierd"`
