# End-to-end test report

Generated 11/23/2026, 11:07:55 PM · 100 sentences × 3 modes, typed into the real app in headless Chrome.
Learning between sentences: OFF (reset before every sentence) · Claude stage: OFF

## Overall

| Measure | Off | Standard | Selective |
|---|---|---|---|
| Sentences fully correct | 75.0% | 20.0% | 95.0% |
| Typos fixed (of 25) | 0.0% | 92.0% | 88.0% |
| Typos "fixed" to the wrong word | 0 | 1 | 1 |
| Intentional non-dictionary words kept (of 277) | 100.0% | 13.0% | 99.3% |
| Words wrongly changed (total) | 0 | 241 | 2 |
| · name words kept (n=52) | 100.0% | 34.6% | 100.0% |
| · hinglish words kept (n=169) | 100.0% | 5.9% | 99.4% |
| · spanish words kept (n=56) | 100.0% | 14.3% | 98.2% |
| · other words kept (n=0) | – | – | – |

## By language group

| Group | Mode | Sentences fully correct | Typos fixed | Intentional kept | Wrongly changed |
|---|---|---|---|---|---|
| hinglish | Off | 71.4% | 0.0% | 100.0% | 0 |
| hinglish | Standard | 0.0% | 90.0% | 7.9% | 164 |
| hinglish | Selective | 94.3% | 90.0% | 99.4% | 1 |
| spanglish | Off | 83.3% | 0.0% | 100.0% | 0 |
| spanglish | Standard | 3.3% | 100.0% | 14.7% | 58 |
| spanglish | Selective | 96.7% | 100.0% | 98.5% | 1 |
| english | Off | 71.4% | 0.0% | 100.0% | 0 |
| english | Standard | 54.3% | 90.0% | 38.7% | 19 |
| english | Selective | 94.3% | 80.0% | 100.0% | 0 |

## Smoke tests of the rest of the app

- ✅ Compare tab renders 3 modes for every example
- ✅ Study: full session (1 sentence × 3 keyboards) saves data
- ✅ Results tab shows charts for the saved session
- ✅ Settings tab renders contacts and Claude status
- ✅ No JavaScript errors in the page

## Selective-mode failures (5)

| # | Group | Typed | Got | Wanted | Problem words |
|---|---|---|---|---|---|
| 6 | hinglish | mujhe ek coffee chahiye abhi, so slepy | mujhe ek coffee chahiye abhi, so slept | mujhe ek coffee chahiye abhi, so sleepy | slepy→slept (typo-wrong-fix, english) |
| 24 | hinglish | Ganpati bappa morya, sabko shubhkamnaye | Ganpati bappa moray, sabko shubhkamnaye | Ganpati bappa morya, sabko shubhkamnaye | morya,→moray, (wrongly-changed, hinglish) |
| 59 | spanglish | no inventes, that is impossible | no invented, that is impossible | no inventes, that is impossible | inventes,→invented, (wrongly-changed, spanish) |
| 66 | english | Thanks Chidinma, the slides look grate | Thanks Chidinma, the slides look grate | Thanks Chidinma, the slides look great | grate→grate (typo-missed, english) |
| 99 | english | I accidently deleted the photos | I accidently deleted the photos | I accidentally deleted the photos | accidently→accidently (typo-missed, english) |
