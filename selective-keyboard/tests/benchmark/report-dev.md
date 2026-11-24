# Benchmark — dev split

380 sentences · model lr-2026-11-24 · 11/23/2026, 10:46:31 PM · 88.0 s

| System | Sentences fully correct | Typos fixed (recall) | Correction precision | F1 | Intentional words kept | Words wrongly changed | Names kept | Hinglish kept | Spanish kept |
|---|---|---|---|---|---|---|---|---|---|
| Off | 14.2% | 0.0% | – | 0.0% | 100.0% | 0 | 100.0% | 100.0% | 100.0% |
| Standard | 1.1% | 92.8% | 14.0% | 24.4% | 15.7% | 2415 | 12.5% | 16.0% | 11.5% |
| Selective v1 (Phase 1 rules) | 71.1% | 84.4% | 81.8% | 83.1% | 97.9% | 59 | 80.0% | 98.7% | 88.5% |
| Selective v2 (left context only) | 78.2% | 82.3% | 92.2% | 87.0% | 99.5% | 14 | 100.0% | 99.5% | 99.2% |
| Selective v2 (bidirectional) | 78.7% | 83.7% | 91.4% | 87.4% | 99.4% | 17 | 100.0% | 99.4% | 98.5% |

Counts: 430 typos, 2864 intentional non-dictionary words.

## By language group (sentences fully correct)

| System | hinglish | english | spanglish |
|---|---|---|---|
| Off | 13.0% | 17.5% | 20.0% |
| Standard | 0.0% | 10.0% | 0.0% |
| Selective v1 (Phase 1 rules) | 72.3% | 72.5% | 60.0% |
| Selective v2 (left context only) | 74.7% | 97.5% | 85.0% |
| Selective v2 (bidirectional) | 75.0% | 97.5% | 87.5% |

## Selective v2 failures (81, first 60)

| id | Typed | Got | Problem words |
|---|---|---|---|
| dev-1 | pan yeahh apne hissab se bna lo jo apko suit kre | pan yeahh apne hissab se bna lo jo apko suit kre | yeahh→yeahh (typo-missed, english) |
| dev-9 | shs i love you me ye bat apne trdending memes | she i love you me ye bat apne trdending memes | trdending→trdending (typo-missed, english) |
| dev-11 | mat karo apne job pe dhyan do jon mila | mat karo apne job pe dhyan do jon mila | jon→jon (typo-missed, english) |
| dev-14 | i tweeted befkre as well apne dekha aaj ha | i tweeted befkre as well apne dekha aaj ha | befkre→befkre (typo-missed, english) |
| dev-15 | fraem karake apne room me laga dena chahiye ye batt mujhe | frame karake apne room me laga dena chahiye ye batt mujhe | batt→batt (typo-missed, english) |
| dev-23 | nah no probkem from my side tey relogin or wait for sometmie apne aap theek ho jayega | nah no problem from my side tey relogin or wait for sometime apne aap theek ho jayega | tey→tey (typo-missed, english) |
| dev-24 | sgark hete vikas ko jo bola o mene apne kano se suna hai dono gunde milkar bole the | sgark here vikas ko jo bola o mene apne kano se suna hai dono gunde milkar bole the | sgark→sgark (typo-missed, english) |
| dev-25 | koi comment mat krna is pos par apko apne apne ex ki kasam hai | koi comment mat krna is pos par apko apne apne ex ki kasam hai | pos→pos (typo-missed, english) |
| dev-28 | dil charm so true makers ne kudh apne hi shkow ki band bja de h | dil charm so true makers ne kudh apne hi shkow ki band bja de h | shkow→shkow (typo-missed, english) |
| dev-34 | ha apne diye hai na or aaj ghar me rakhne ki jagah nhi hai thak u | ha apne diye hai na or aaj ghar me rakhne ki jagah nhi hai thak u | thak→thak (typo-missed, english) |
| dev-45 | angt mein kuch nahi hona sab minister ka khayali pulao paayenge phir lad jhagad k apne ghar | angst mein kuch nahi hona sab minister ka khayali pulao paayenge phir lad jhagad k apne ghar | angt→angst (typo-wrong-fix, english) |
| dev-47 | sidha nahi hu bahut teda hu apne padha hoga byu one grt one free wala formua apply hoga | sidha nahi hu bahut tea hu apne padha hoga buy one get one free wala formula apply hoga | teda→tea (wrongly-changed, hinglish) |
| dev-52 | khiladi siii tiwari ab tu apne bap se bhs karega c amp wakter ke chmche | khiladi siii tiwari ab tu apne bap se bus karega c amp waiter ke chmche | bhs→bus (wrongly-changed, hinglish) |
| dev-56 | mereko pata tha kam ayegae so aseem ral god so apne ovfer reject kiya | mereko pata tha kam ayegae so seem real god so apne offer reject kiya | aseem→seem (wrongly-changed, hinglish); ral→real (typo-wrong-fix, english) |
| dev-58 | laraib fatima wo apne lia ek naya piyar dhoond reha hai sas for yku | laraib fatima wo apne lia ek naya piyar dhoond reha hai was for you | sas→was (typo-wrong-fix, english) |
| dev-62 | really shamefull arrsst this girl marane ka adhikar kisne diya apne spuer sta bana rhi | really shameful arrest this girl marane ka adhikar kisne diya apne super stay bana rhi | shamefull→shameful (wrongly-changed, hinglish); sta→stay (typo-wrong-fix, english) |
| dev-66 | toh apne lodi medoa ne toh shahrukh ko anurag bol diya tha bina fact check kiye uska kya | toh apne lodi medoa ne toh shahrukh ko anurag bol diya tha bina fact check kiye uska kya | medoa→medoa (typo-missed, english) |
| dev-68 | hate myy mind idhr kya chaii ki dukkan he jao apne apne ghar pe bola twitter pe nahi | hate my mind idhr kya chaii ki dukkan he jao apne apne ghar pe bola twitter pe nahi | myy→my (wrongly-changed, hinglish) |
| dev-70 | sikeryali ali bhai kal se khan sahab ko bechaen kar diya hy apne is tweetr trnd se | sikeryali ali bhai kal se khan sahab ko bechaen kar diya hy apne is tweet tend se | tweetr→tweet (typo-wrong-fix, english); trnd→tend (typo-wrong-fix, english) |
| dev-74 | apne to labojur work krke bnaya h apna sara property | apne to labojur work krke bnaya h apna sara property | labojur→labojur (typo-missed, english) |
| dev-75 | that s not thg life woh apne heatr ko ullu banae ka jugad hai | that s not thg life woh apne heart ko ullu banae ka jugad hai | thg→thg (typo-missed, english) |
| dev-78 | thoda couple dance apne mjmmy papa ko bhi sikha do | thoda couple dance apne mjmmy papa ko bhi sikha do | mjmmy→mjmmy (typo-missed, english) |
| dev-94 | haa to bhai jaha se apne google karke dekha h waha gurjar worr bhi dek lo | haa to bhai jaha se apne google karke dekha h waha gurjar worry bhi dek lo | worr→worry (typo-wrong-fix, english) |
| dev-99 | i aree women apne adhikaro ka bahut misuse kar rahi hain | i aree women apne adhikaro ka bahut misuse kar rahi hain | aree→aree (typo-missed, english) |
| dev-103 | shantt i may not be wrong lekin apne shyd first time abba ki photo psot ki ho | shantt i may not be wrong lekin apne shyd first time abba ki photo psot ki ho | psot→psot (typo-missed, english) |
| dev-109 | bht confkdence level hi sab kuch deside karta hai ap confiddent rho apne ap picrture clear ho jayegi | but confidence level hi sab kuch desire karta hai ap confident rho apne ap picture clear ho jayegi | deside→desire (typo-wrong-fix, english) |
| dev-113 | irocco gsrmany se bronze mstch hua mwn s hockey ka to apne chance jyada hai | irocco Germany se bronze match hua man s hockey ka to apne chance jyada hai | mwn→man (typo-wrong-fix, english) |
| dev-116 | bavkup account se apne account ko dekh ke mazaa aaya | bavkup account se apne account ko dekh ke mazaa aaya | bavkup→bavkup (typo-missed, english) |
| dev-122 | w a s kya khub baat ki apne | w a s kya khub baat ki apne | baat→baat (typo-missed, english) |
| dev-126 | pandaa charsi meri jawns apne block hona hay ya mte | pandaa charsi meri jawns apne block hona hay ya mte | mte→mte (typo-missed, english) |
| dev-127 | shafd apne video call ko gyan se nahi deykh to tripa kar ke deykh uske baad kuj bole | shard apne video call ko gyan se nahi deykh to trips kar ke deykh uske baad kuj bole | tripa→trips (wrongly-changed, hinglish) |
| dev-130 | rae apne toh proper noun hi chahge kar diya | rae apne toh proper noun hi chahge kar diya | rae→rae (typo-missed, english); chahge→chahge (typo-missed, english) |
| dev-131 | mahaveer ji apne vidro nahi dekha hai video upload hai phir jstify kariyega | mahaveer ji apne vidro nahi dekha hai video upload hai phir justify kariyega | vidro→vidro (typo-missed, english) |
| dev-132 | quote karo apne apne mobile se liye beah k photo ko | quote karo apne apne mobile se liye beah k photo ko | beah→beah (typo-missed, english) |
| dev-136 | armada tu pehla chu hai jo apne tweet khud liuke karta hai | armada tu pehla chu hai jo apne tweet khud liuke karta hai | liuke→liuke (typo-missed, english) |
| dev-139 | abir ne rqng diya mishtu ko apne rang me shaheersheikh rheasharma yehrishteyhainpyaarke mishbir | air ne rang diya mishtu ko apne rang me shaheersheikh rheasharma yehrishteyhainpyaarke mishbir | abir→air (wrongly-changed, hinglish) |
| dev-153 | apne ammi ko v puchh lo kahi tere paida hone k pochhe raww ka v haat na ho | apne ammi ko v puchh lo kahi tere paida hone k pochhe raww ka v haat na ho | raww→raww (typo-missed, english) |
| dev-167 | ha tho apne hi fzandom ke inner guilt tho feel hota hai | ha tho apne hi fzandom ke inner guilt tho feel hota hai | fzandom→fzandom (typo-missed, english) |
| dev-170 | yhi same dialgue apne lwgend sid shukla ne bola tha | yhi same dialogue apne legend sid shukla ne bola tha | sid→sid (typo-missed, english) |
| dev-173 | issliye jitna bhi shiifing karan hai twitter pe karo apne tay me without tagging theem | issliye jitna bhi shiifing karan hai twitter pe karo apne tay me without tagging them | tay→tay (typo-missed, english) |
| dev-174 | hey slin peeling from face apne aap is it nirmal kya | hey skin peeling from face apne aap is it nirmal kya | nirmal→nirmal (typo-missed, english) |
| dev-175 | kya mara kan sir apne ore bhai | kya mara kan sir apne ore bhai | kan→kan (typo-missed, english) |
| dev-176 | apne paao par khud kulhaari maarna gyeah i hvae dlne this today and it hurts | apne paao par khud kulhaari maarna gyeah i have done this today and it hurts | gyeah→gyeah (typo-missed, english) |
| dev-180 | abey ajib madarchod hai tum apne counytry k flg se kya embarrassment hona | abey ajib madarchod hai tum apne country k fly se kya embarrassment hona | flg→fly (typo-wrong-fix, english) |
| dev-182 | ye jyada hogaya be ritesh deletee kar apne sir ko modi ji se compare karna bewkoofi hai | ye jyada hogaya be rites delete kar apne sir ko modi ji se compare karna bewkoofi hai | ritesh→rites (wrongly-changed, hinglish) |
| dev-186 | bina maharashtra ke release hogi bel bottom bolde apne baap ko | bina maharashtra ke release hogi bel bottom bolde apne baap ko | bel→bel (typo-missed, english) |
| dev-190 | pagal log hai apne life ka frustration yha nikalte unko kya pta apne ido ko hi hurt krre | pagal log hai apne life ka frustration yha nikalte unko kya pta apne ido ko hi hurt krre | ido→ido (typo-missed, english) |
| dev-196 | bhai ye saare indian parents apne bacho ko indiqan idol ke contestantw se compare krte hai kya | bhai ye saare indian parents apne bacho ko indiqan idol ke contestants se compare krte hai kya | indiqan→indiqan (typo-missed, english) |
| dev-198 | shukla gill dekh rhe ho apne fans ka professionalism great great work guysss | shukla gill dekh rhe ho apne fans ka professionalism great great work guys | guysss→guys (wrongly-changed, hinglish) |
| dev-202 | kab apne pairon pe khade hoge janab ab eal lifw ka most self asked questiohn hai | kab apne pairon pe khade hoge janab ab earl life ka most self asked question hai | eal→earl (typo-wrong-fix, english) |
| dev-208 | famaly yeh kon nibba hai apne photo pe kutta kyu laga diya be tunw | family yeh kon nibba hai apne photo pe kutta kyu laga diya be tune | famaly→family (wrongly-changed, hinglish) |
| dev-211 | heer aur ranjhaa naam k majaak bana diya apne chi shhame on youu makers ravidubey mehta udaariyaan | heer aur ranjhaa naam k majaak bana diya apne chi shhame on you makers ravidubey mehta udaariyaan | shhame→shhame (typo-missed, english) |
| dev-214 | because apne khqn saab khud hi bollywood hain | because apne khqn saab khud hi bollywood hain | khqn→khqn (typo-missed, english) |
| dev-215 | wwedding photo shoot bt rajdhani express kyun dodayi apne ko localll chalti thi mehndihairachnewaali raghvi shivangikhedkar saiketanrao | wedding photo shoot bt rajdhani express kyun dodayi apne ko local chalti thi mehndihairachnewaali raghvi shivangikhedkar saiketanrao | localll→local (wrongly-changed, hinglish) |
| dev-218 | it iss ko armmy ne litt kerwa di iss liay bechara apne bolots se bahir ho ruha ha | it iss ko army ne litt kerwa di iss liay bechara apne boots se bahir ho ruha ha | litt→litt (typo-missed, english) |
| dev-221 | so rtue kaha hath rakhu bhai and pse apne aap gayab hi ho jata hai sksksks | so true kaha hath rakhu bhai and pse apne aap gayab hi ho jata hai sksksks | pse→pse (typo-missed, english) |
| dev-225 | behtareen baat boli apne tue words good night n swet dreams | behtareen baat boli apne the words good night n sweet dreams | tue→the (typo-wrong-fix, english) |
| dev-235 | kudi arde mehnat karo home purchase karke regjster apne naam kara lena | kudi arde mehnat karo home purchase karke register apne naam kara lena | arde→arde (typo-missed, english) |
| dev-237 | namak usey apne heihgt k hisaab se modify karva lo simle | namak usey apne height k hisaab se modify karva lo simle | simle→simle (typo-missed, english) |
| dev-238 | filmy to bsat pakadna seekh liya apne | filmy to beat pakadna seekh liya apne | bsat→beat (typo-wrong-fix, english) |
