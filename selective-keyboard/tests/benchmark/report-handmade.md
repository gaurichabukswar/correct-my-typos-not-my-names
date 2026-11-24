# Benchmark — handmade split

160 sentences · model lr-2026-11-24 · 11/23/2026, 11:21:57 PM · 17.2 s

| System | Sentences fully correct | Typos fixed (recall) | Correction precision | F1 | Intentional words kept | Words wrongly changed | Names kept | Hinglish kept | Spanish kept |
|---|---|---|---|---|---|---|---|---|---|
| Off | 63.8% | 0.0% | – | 0.0% | 100.0% | 0 | 100.0% | 100.0% | 100.0% |
| Standard | 20.6% | 90.2% | 12.8% | 22.4% | 8.2% | 370 | 20.3% | 5.6% | 3.8% |
| Selective v1 (Phase 1 rules) | 90.0% | 88.5% | 80.6% | 84.4% | 97.8% | 9 | 93.2% | 100.0% | 96.2% |
| Selective v2 (left context only) | 94.4% | 85.2% | 94.5% | 89.7% | 100.0% | 0 | 100.0% | 100.0% | 100.0% |
| Selective v2 (bidirectional) | 95.0% | 86.9% | 96.4% | 91.4% | 100.0% | 0 | 100.0% | 100.0% | 100.0% |

Counts: 61 typos, 403 intentional non-dictionary words.

## By language group (sentences fully correct)

| System | hinglish | spanglish | english |
|---|---|---|---|
| Off | 63.3% | 74.0% | 54.0% |
| Standard | 0.0% | 10.0% | 56.0% |
| Selective v1 (Phase 1 rules) | 95.0% | 90.0% | 84.0% |
| Selective v2 (left context only) | 95.0% | 94.0% | 94.0% |
| Selective v2 (bidirectional) | 95.0% | 94.0% | 96.0% |

## Selective v2 failures (8, first 60)

| id | Typed | Got | Problem words |
|---|---|---|---|
| hand-16 | Chinmay ne exam mein top kiya, so prowd of him | Chinmay ne exam mein top kiya, so prowd of him | prowd→prowd (typo-missed, english) |
| hand-22 | traffic bahut zyada hai, I will be lte | traffic bahut zyada hai, I will be let | lte→let (typo-wrong-fix, english) |
| hand-57 | nahu yaar, mai nahi aa sakta | nahu yaar, mai nahi aa sakta | nahu→nahu (typo-missed, hinglish) |
| hand-75 | te quiero mucho, see you tonite | te quiero mucho, see you tonite | tonite→tonite (typo-missed, english) |
| hand-83 | bueno, let me know when you are reddy | bueno, let me know when you are reddy | reddy→reddy (typo-missed, english) |
| hand-100 | que onda, are we still on for tonite | que onda, are we still on for tonite | tonite→tonite (typo-missed, english) |
| hand-143 | Kofi lent me his calculater | Kofi lent me his calculated | calculater→calculated (typo-wrong-fix, english) |
| hand-153 | I need to buy a new chargre | I need to buy a new chargre | chargre→chargre (typo-missed, english) |
