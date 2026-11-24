# Benchmark — holdout split

100 sentences · model lr-2026-11-24 · 11/23/2026, 11:22:11 PM · 12.4 s

| System | Sentences fully correct | Typos fixed (recall) | Correction precision | F1 | Intentional words kept | Words wrongly changed | Names kept | Hinglish kept | Spanish kept |
|---|---|---|---|---|---|---|---|---|---|
| Off | 75.0% | 0.0% | – | 0.0% | 100.0% | 0 | 100.0% | 100.0% | 100.0% |
| Standard | 20.0% | 92.0% | 8.7% | 15.9% | 13.0% | 241 | 34.6% | 6.0% | 14.0% |
| Selective v1 (Phase 1 rules) | 96.0% | 88.0% | 91.7% | 89.8% | 99.6% | 1 | 100.0% | 100.0% | 98.2% |
| Selective v2 (left context only) | 96.0% | 88.0% | 91.7% | 89.8% | 99.6% | 1 | 100.0% | 100.0% | 98.2% |
| Selective v2 (bidirectional) | 95.0% | 88.0% | 88.0% | 88.0% | 99.3% | 2 | 100.0% | 99.4% | 98.2% |

Counts: 25 typos, 277 intentional non-dictionary words.

## By language group (sentences fully correct)

| System | hinglish | spanglish | english |
|---|---|---|---|
| Off | 71.4% | 83.3% | 71.4% |
| Standard | 0.0% | 3.3% | 54.3% |
| Selective v1 (Phase 1 rules) | 94.3% | 96.7% | 97.1% |
| Selective v2 (left context only) | 97.1% | 96.7% | 94.3% |
| Selective v2 (bidirectional) | 94.3% | 96.7% | 94.3% |

## Selective v2 failures (5, first 60)

| id | Typed | Got | Problem words |
|---|---|---|---|
| hand-6 | mujhe ek coffee chahiye abhi, so slepy | mujhe ek coffee chahiye abhi, so slept | slepy→slept (typo-wrong-fix, english) |
| hand-24 | Ganpati bappa morya, sabko shubhkamnaye | Ganpati bappa moray, sabko shubhkamnaye | morya,→moray, (wrongly-changed, hinglish) |
| hand-59 | no inventes, that is impossible | no invented, that is impossible | inventes,→invented, (wrongly-changed, spanish) |
| hand-66 | Thanks Chidinma, the slides look grate | Thanks Chidinma, the slides look grate | grate→grate (typo-missed, english) |
| hand-99 | I accidently deleted the photos | I accidently deleted the photos | accidently→accidently (typo-missed, english) |
