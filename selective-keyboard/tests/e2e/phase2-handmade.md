# End-to-end test report

Generated 11/23/2026, 11:06:01 PM · 160 sentences × 3 modes, typed into the real app in headless Chrome.
Learning between sentences: OFF (reset before every sentence) · Claude stage: OFF

## Overall

| Measure | Off | Standard | Selective |
|---|---|---|---|
| Sentences fully correct | 63.8% | 20.6% | 95.0% |
| Typos fixed (of 61) | 0.0% | 90.2% | 86.9% |
| Typos "fixed" to the wrong word | 0 | 6 | 2 |
| Intentional non-dictionary words kept (of 403) | 100.0% | 8.2% | 100.0% |
| Words wrongly changed (total) | 0 | 370 | 0 |
| · name words kept (n=74) | 100.0% | 20.3% | 100.0% |
| · hinglish words kept (n=249) | 100.0% | 5.6% | 100.0% |
| · spanish words kept (n=78) | 100.0% | 3.8% | 100.0% |
| · other words kept (n=2) | 100.0% | 50.0% | 100.0% |

## By language group

| Group | Mode | Sentences fully correct | Typos fixed | Intentional kept | Wrongly changed |
|---|---|---|---|---|---|
| hinglish | Off | 63.3% | 0.0% | 100.0% | 0 |
| hinglish | Standard | 0.0% | 91.7% | 6.3% | 252 |
| hinglish | Selective | 95.0% | 87.5% | 100.0% | 0 |
| spanglish | Off | 74.0% | 0.0% | 100.0% | 0 |
| spanglish | Standard | 10.0% | 84.6% | 7.1% | 91 |
| spanglish | Selective | 94.0% | 76.9% | 100.0% | 0 |
| english | Off | 54.0% | 0.0% | 100.0% | 0 |
| english | Standard | 56.0% | 91.7% | 25.0% | 27 |
| english | Selective | 96.0% | 91.7% | 100.0% | 0 |

## Smoke tests of the rest of the app

- ✅ Compare tab renders 3 modes for every example
- ✅ Study: full session (1 sentence × 3 keyboards) saves data
- ✅ Results tab shows charts for the saved session
- ✅ Settings tab renders contacts and Claude status
- ✅ No JavaScript errors in the page

## Selective-mode failures (8)

| # | Group | Typed | Got | Wanted | Problem words |
|---|---|---|---|---|---|
| 16 | hinglish | Chinmay ne exam mein top kiya, so prowd of him | Chinmay ne exam mein top kiya, so prowd of him | Chinmay ne exam mein top kiya, so proud of him | prowd→prowd (typo-missed, english) |
| 22 | hinglish | traffic bahut zyada hai, I will be lte | traffic bahut zyada hai, I will be let | traffic bahut zyada hai, I will be late | lte→let (typo-wrong-fix, english) |
| 57 | hinglish | nahu yaar, mai nahi aa sakta | nahu yaar, mai nahi aa sakta | nahi yaar, mai nahi aa sakta | nahu→nahu (typo-missed, hinglish) |
| 75 | spanglish | te quiero mucho, see you tonite | te quiero mucho, see you tonite | te quiero mucho, see you tonight | tonite→tonite (typo-missed, english) |
| 83 | spanglish | bueno, let me know when you are reddy | bueno, let me know when you are reddy | bueno, let me know when you are ready | reddy→reddy (typo-missed, english) |
| 100 | spanglish | que onda, are we still on for tonite | que onda, are we still on for tonite | que onda, are we still on for tonight | tonite→tonite (typo-missed, english) |
| 143 | english | Kofi lent me his calculater | Kofi lent me his calculated | Kofi lent me his calculator | calculater→calculated (typo-wrong-fix, english) |
| 153 | english | I need to buy a new chargre | I need to buy a new chargre | I need to buy a new charger | chargre→chargre (typo-missed, english) |
