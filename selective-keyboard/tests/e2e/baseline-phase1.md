# End-to-end test report

Generated 11/23/2026, 6:57:56 PM · 160 sentences × 3 modes, typed into the real app in headless Chrome.
Learning between sentences: OFF (reset before every sentence) · Claude stage: OFF

## Overall

| Measure | Off | Standard | Selective |
|---|---|---|---|
| Sentences fully correct | 63.8% | 20.0% | 83.1% |
| Typos fixed (of 61) | 0.0% | 86.9% | 86.9% |
| Typos "fixed" to the wrong word | 0 | 8 | 5 |
| Intentional non-dictionary words kept (of 404) | 100.0% | 9.7% | 94.3% |
| Words wrongly changed (total) | 0 | 365 | 23 |
| · name words kept (n=74) | 100.0% | 25.7% | 94.6% |
| · hinglish words kept (n=253) | 100.0% | 6.3% | 97.6% |
| · spanish words kept (n=75) | 100.0% | 4.0% | 84.0% |
| · other words kept (n=2) | 100.0% | 50.0% | 50.0% |

## By language group

| Group | Mode | Sentences fully correct | Typos fixed | Intentional kept | Wrongly changed |
|---|---|---|---|---|---|
| hinglish | Off | 63.3% | 0.0% | 100.0% | 0 |
| hinglish | Standard | 0.0% | 91.7% | 7.4% | 250 |
| hinglish | Selective | 85.0% | 91.7% | 97.0% | 8 |
| spanglish | Off | 74.0% | 0.0% | 100.0% | 0 |
| spanglish | Standard | 8.0% | 76.9% | 9.2% | 89 |
| spanglish | Selective | 76.0% | 76.9% | 87.8% | 12 |
| english | Off | 54.0% | 0.0% | 100.0% | 0 |
| english | Standard | 56.0% | 87.5% | 27.8% | 26 |
| english | Selective | 88.0% | 87.5% | 91.7% | 3 |

## Smoke tests of the rest of the app

- ✅ Compare tab renders 3 modes for every example
- ✅ Study: full session (1 sentence × 3 keyboards) saves data
- ✅ Results tab shows charts for the saved session
- ✅ Settings tab renders contacts and Claude status
- ✅ No JavaScript errors in the page

## Selective-mode failures (27)

| # | Group | Typed | Got | Wanted | Problem words |
|---|---|---|---|---|---|
| 11 | hinglish | bhai tu kab aa raha hai party pe | bhai tu kab a raha hai party pe | bhai tu kab aa raha hai party pe | aa→a (wrongly-changed, hinglish) |
| 22 | hinglish | traffic bahut zyada hai, I will be lte | traffic bahut zyada hai, I will be let | traffic bahut zyada hai, I will be late | lte→let (typo-wrong-fix, english) |
| 31 | hinglish | Sneha aur Kavya dono aa rahi hain | Sneha aur Kavya dono a rahi hain | Sneha aur Kavya dono aa rahi hain | aa→a (wrongly-changed, hinglish) |
| 35 | hinglish | Harshal ka birthday hai, cake order karna hai | Marshal ka birthday hai, cake order karna hai | Harshal ka birthday hai, cake order karna hai | Harshal→Marshal (wrongly-changed, name) |
| 40 | hinglish | Rohit bhaiya se poochna padega pehle | Robot bhaiya se poochna padega pehle | Rohit bhaiya se poochna padega pehle | Rohit→Robot (wrongly-changed, name) |
| 48 | hinglish | bhai wifi kaam nahi kar raha | bhai wife kaam nahi kar raha | bhai wifi kaam nahi kar raha | wifi→wife (wrongly-changed, hinglish) |
| 50 | hinglish | achha suno, Tejas bhi aa raha hai | achha suno, Tejas bhi a raha hai | achha suno, Tejas bhi aa raha hai | aa→a (wrongly-changed, hinglish) |
| 57 | hinglish | nahu yaar, mai nahi aa sakta | nahu yaar, mai nahi a sakta | nahi yaar, mai nahi aa sakta | nahu→nahu (typo-missed, hinglish); aa→a (wrongly-changed, hinglish) |
| 59 | hinglish | sach mein? mujhe toh pata hi nahi tha | each mein? mujhe toh pata hi nahi tha | sach mein? mujhe toh pata hi nahi tha | sach→each (wrongly-changed, hinglish) |
| 69 | spanglish | mi abuela is making pozole for la familia | mi abuela is making pole for la familia | mi abuela is making pozole for la familia | pozole→pole (wrongly-changed, spanish) |
| 75 | spanglish | te quiero mucho, see you tonite | the quiero mucho, see you tonite | te quiero mucho, see you tonight | te→the (wrongly-changed, spanish); tonite→tonite (typo-missed, english) |
| 78 | spanglish | estoy en el trafico, running late | estoy en el traffic, running late | estoy en el trafico, running late | trafico,→traffic, (wrongly-changed, spanish) |
| 82 | spanglish | dile a Javier que I said hi | file a Javier que I said hi | dile a Javier que I said hi | dile→file (wrongly-changed, spanish) |
| 86 | spanglish | that test was so dificil, I am dead | that test was so difficult, I am dead | that test was so dificil, I am dead | dificil,→difficult, (wrongly-changed, spanish) |
| 89 | spanglish | no manches, that is crazy | no matches, that is crazy | no manches, that is crazy | manches,→matches, (wrongly-changed, spanish) |
| 95 | spanglish | ay no, I left my keys en la casa | ay no, I left my keys in la casa | ay no, I left my keys en la casa | en→in (wrongly-changed, spanish) |
| 100 | spanglish | que onda, are we still on for tonite | que onda, are we still on for tonite | que onda, are we still on for tonight | tonite→tonite (typo-missed, english) |
| 104 | spanglish | echale ganas on your exam | exhale hands on your exam | echale ganas on your exam | echale→exhale (wrongly-changed, spanish); ganas→hands (wrongly-changed, spanish) |
| 107 | spanglish | dale, I will text you latr | dale, I will text you late | dale, I will text you later | latr→late (typo-wrong-fix, english) |
| 108 | spanglish | Ximena trajo pan dulce for breakfast | Ximena trajo pan dude for breakfast | Ximena trajo pan dulce for breakfast | dulce→dude (wrongly-changed, spanish) |
| 110 | spanglish | Marisol cooked arroz con pollo, so goood | Marisol cooked arrow con polo, so good | Marisol cooked arroz con pollo, so good | arroz→arrow (wrongly-changed, spanish); pollo,→polo, (wrongly-changed, spanish) |
| 129 | english | did you watch the game lst night | did you watch the game let night | did you watch the game last night | lst→let (typo-wrong-fix, english) |
| 139 | english | Itzel says the class moved to Wednesday | Itself says the class moved to Wednesday | Itzel says the class moved to Wednesday | Itzel→Itself (wrongly-changed, name) |
| 143 | english | Kofi lent me his calculater | Kofi lent me his calculated | Kofi lent me his calculator | calculater→calculated (typo-wrong-fix, english) |
| 145 | english | tell Shravani I said congrats | tell Shravani I said contrast | tell Shravani I said congrats | congrats→contrast (wrongly-changed, other) |
| 153 | english | I need to buy a new chargre | I need to buy a new charge | I need to buy a new charger | chargre→charge (typo-wrong-fix, english) |
| 159 | english | Yohan and Mateus are playing soccer | Than and Mateus are playing soccer | Yohan and Mateus are playing soccer | Yohan→Than (wrongly-changed, name) |
