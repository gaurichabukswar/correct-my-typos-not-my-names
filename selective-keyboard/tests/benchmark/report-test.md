# Benchmark — test split

787 sentences · model lr-2026-11-24 · 11/23/2026, 10:55:48 PM · 521.7 s

| System | Sentences fully correct | Typos fixed (recall) | Correction precision | F1 | Intentional words kept | Words wrongly changed | Names kept | Hinglish kept | Spanish kept |
|---|---|---|---|---|---|---|---|---|---|
| Off | 12.6% | 0.0% | – | 0.0% | 100.0% | 0 | 100.0% | 100.0% | 100.0% |
| Standard | 2.3% | 91.3% | 15.2% | 26.1% | 16.8% | 4613 | 17.5% | 16.8% | 18.4% |
| Selective v1 (Phase 1 rules) | 68.7% | 83.6% | 80.0% | 81.8% | 97.4% | 142 | 84.2% | 98.8% | 85.2% |
| Selective v2 (left context only) | 75.2% | 82.8% | 89.2% | 85.9% | 99.0% | 54 | 97.5% | 99.5% | 93.9% |
| Selective v2 (bidirectional) | 75.6% | 83.5% | 89.2% | 86.3% | 99.0% | 57 | 97.5% | 99.5% | 93.7% |
|   − without edit | 12.6% | 0.0% | – | 0.0% | 100.0% | 0 | 100.0% | 100.0% | 100.0% |
|   − without context | 75.7% | 83.3% | 89.8% | 86.4% | 99.0% | 53 | 96.7% | 99.5% | 94.2% |
|   − without caps | 75.5% | 83.6% | 89.0% | 86.2% | 98.9% | 59 | 95.8% | 99.5% | 93.7% |
|   − without slang | 75.6% | 83.5% | 89.2% | 86.3% | 99.0% | 57 | 97.5% | 99.5% | 93.7% |
|   − without name | 75.9% | 83.8% | 89.2% | 86.5% | 99.0% | 57 | 97.5% | 99.5% | 93.7% |
|   − without lang | 69.8% | 86.1% | 80.9% | 83.4% | 97.4% | 146 | 96.7% | 98.5% | 84.5% |

Counts: 921 typos, 5546 intentional non-dictionary words.

## By language group (sentences fully correct)

| System | hinglish | english | spanglish |
|---|---|---|---|
| Off | 12.1% | 13.3% | 14.2% |
| Standard | 0.0% | 15.0% | 0.0% |
| Selective v1 (Phase 1 rules) | 73.1% | 70.0% | 47.5% |
| Selective v2 (left context only) | 73.9% | 88.3% | 68.3% |
| Selective v2 (bidirectional) | 73.9% | 89.2% | 70.0% |
|   − without edit | 12.1% | 13.3% | 14.2% |
|   − without context | 74.4% | 88.3% | 69.2% |
|   − without caps | 73.9% | 88.3% | 70.0% |
|   − without slang | 73.9% | 89.2% | 70.0% |
|   − without name | 74.2% | 89.2% | 70.0% |
|   − without lang | 70.4% | 89.2% | 47.5% |

## Selective v2 failures (192, first 60)

| id | Typed | Got | Problem words |
|---|---|---|---|
| test-7 | edits kisi ko kyu apne apl ko chuna curly | edits kisi ko kyu apne all ko chuna curly | apl→all (typo-wrong-fix, english) |
| test-10 | in madam ka level check kren or yeh apne aap ko journalist kehti hai ruip jurnalism | in madam ka level check kren or yeh apne aap ko journalist kehti hai ruip journalism | ruip→ruip (typo-missed, english) |
| test-11 | keeo loving urselves ap apne heo ho wesupportstylerug justiceforsushantsinghrajput justicefordishasalian | keep loving urselves ap apne heo ho wesupportstylerug justiceforsushantsinghrajput justicefordishasalian | heo→heo (typo-missed, english) |
| test-12 | moonestic kitni ker li haii apne i ean konsa saal ya semester | moonestic kitni ker li haii apne i ean konsa saal ya semester | ean→ean (typo-missed, english) |
| test-13 | rea kig apne idol ke khud hatw latte ho tumlog | rea king apne idol ke khud hate latte ho tumlog | rea→rea (typo-missed, english) |
| test-22 | hum to sab karain gagy aap to help karo apne dosto ki | hum to sab karain gagy aap to help karo apne dosto ki | gagy→gagy (typo-missed, english) |
| test-24 | if yku thhink break up hurts teh mst kabhi apne sarcasm ko explain karna pada hai | if you think break up hurts teh mst kabhi apne sarcasm ko explain karna pada hai | teh→teh (typo-missed, english); mst→mst (typo-missed, english) |
| test-25 | apne kaam se kaam rakho yehi ek mool mantra hai jitna ho sake ret leave it on gof | apne kaam se kaam rakho yehi ek mool mantra hai jitna ho sake rest leave it on got | gof→got (typo-wrong-fix, english) |
| test-29 | drone apne mom dad seh baat karoo kitna time lagha kaar banaia apl koh | drone apne mom dad seh baat karoo kitna time lagha kaar banaia all koh | apl→all (typo-wrong-fix, english) |
| test-35 | gilp saath me apne frkiend shukla ko bhi dikhana after all he is ths male lead opposite yku | gilp saath me apne friend shukla ko bhi dikhana after all he is the male lead opposite you | gilp→gilp (typo-missed, english) |
| test-37 | banane parta hoga sometmes use to huy apne wige baby khudh banane bolta hoga | banane parta hoga sometimes use to huy apne wife baby khudh banane bolta hoga | huy→huy (typo-missed, english) |
| test-43 | dono pary kam nhi h sbko apne apne fayde se mtlb h | dono pary kam nhi h sbko apne apne fayde se mtlb h | pary→pary (typo-missed, english) |
| test-52 | doon t teach me chal be apne baap ko mat sikha | doon t teach me chal be apne baap ko mat sikha | doon→doon (typo-missed, english) |
| test-53 | sof block is block unblock aap apne raaste aur hum apne | sof block is block unblock aap apne raaste aur hum apne | sof→sof (typo-missed, english) |
| test-56 | shoaibakhtarpeaceambassador let s mae a trend team tenup apne community ke powdr dekhao | shoaibakhtarpeaceambassador let s mae a trend team tenup apne community ke power dekhao | mae→mae (typo-missed, english) |
| test-60 | kal hai sor aur nae galat type kia apne | kal hai sor aur nae galat type kia apne | sor→sor (typo-missed, english); nae→nae (typo-missed, english) |
| test-64 | dunb gug so truee aur apne baccho ka zyada khyal rakho meri tension na lo | dumb guy so true aur apne baccho ka zyada khyal rakho meri tension na lo | truee→true (wrongly-changed, hinglish) |
| test-67 | public me kyu kehna prifate me apne friends se kaho msg khula hayy mera | public me kyu kehna private me apne friends se kaho msg khula hayy mera | hayy→hayy (typo-missed, english) |
| test-69 | saem sae copy paste apne dharmender ko dekho | same sae copy paste apne dharmender ko dekho | sae→sae (typo-missed, english) |
| test-76 | larka if apne munh miyan mithun banaba had a face | larka if apne munh miyan mithun banaba had a face | banaba→banaba (typo-missed, english) |
| test-78 | apne archer achar papad aur aloo khate hai baalnced diet me islye aise dikhte hai | apne archer achar papa aur aloo khate hai balanced diet me islye aise dikhte hai | papad→papa (wrongly-changed, hinglish) |
| test-97 | jaybe up ke bhaiya log swxiest hain apne inda main | maybe up ke bhaiya log sexiest hain apne inda main | inda→inda (typo-missed, english) |
| test-109 | happ friendship day ranem tu apne shauhar ko bol friendzhip day | happy friendship day ranem tu apne shauhar ko bol friendship day | friendzhip→friendship (wrongly-changed, hinglish) |
| test-121 | ye dekho friendship day ke din apne crush se friendzone hone wale ko bhi happy friendship dag sympathyzone | ye dekho friendship day ke din apne crush se friendzone hone wale ko bhi happy friendship dag sympathyzone | dag→dag (typo-missed, english) |
| test-126 | bhalla sir ful bang on ab to sharm karo kuch log kitna bezzati karwavoge apne | bhalla sir ful bang on ab to sharm karo kuch log kitna bezzati karwavoge apne | ful→ful (typo-missed, english) |
| test-128 | thank you sur aapki wajah se bahot saare ajnabi apne bane hai | thank you sur aapki wajah se bahot saare ajnabi apne bane hai | sur→sur (typo-missed, english) |
| test-131 | haha mediq gayab opposigion gayab mulk a apne desh da stoperasingsikhheritage modimedia hatesfarmers | haha mediq gayab opposition gayab mulk a apne desh da stoperasingsikhheritage modimedia hatesfarmers | mediq→mediq (typo-missed, english) |
| test-135 | moral of the stpry apne kaam se kama rakho sucess jhak maarke peeche bhagegi | moral of the story apne kaam se kama rakho success jhak maarke peeche bhagegi | sucess→success (wrongly-changed, hinglish) |
| test-140 | ab bhi hai but unki fertility rafe jyadi hai apne se | ab bhi hai but unki fertility rafe jyadi hai apne se | rafe→rafe (typo-missed, english) |
| test-146 | small wis apne iss type ka koi small wins kiya h kya | small wish apne iss type ka koi small wins kiya h kya | wis→wish (typo-wrong-fix, english) |
| test-149 | she tumhe apne dil ka dard kese btau he t shitt upr krkr | she tumhe apne dil ka dard kese btau he t shit upr krkr | shitt→shit (typo-wrong-fix, english) |
| test-159 | happy friendship dayy unko bhi jo apne dost ke ache khase reletionship ko tudwa dete hai | happy friendship day unko bhi jo apne dost ke ache khase relationship ko tudwa dete hai | reletionship→relationship (wrongly-changed, hinglish) |
| test-165 | lelo chichaa apne paoa ka naam bhi bhul gyee shame shame | lelo chichaa apne paoa ka naam bhi bhul gyee shame shame | paoa→paoa (typo-missed, english) |
| test-168 | ajar amar wahi apne desh ke induia tirst internation jaye bhad me | ajar amar wahi apne desh ke India first internation jaye bhad me | internation→internation (typo-missed, english) |
| test-171 | fick off jab koi bor hota hai mujhe bula leta hai apne metnions zinda karne ke liye | fuck off jab koi bor hota hai mujhe bula leta hai apne mentions zinda karne ke liye | bor→bor (typo-missed, english) |
| test-172 | helooo konnnnn i am billiiii mujhe apne billey se bat krni hai | hello konnnnn i am billiiii mujhe apne billey se bat krni hai | helooo→hello (wrongly-changed, hinglish) |
| test-178 | sushil kumar ko jaik se nikalwa do shooting me saare medal apne | sushil kumar ko jaik se nikalwa do shooting me saare medal apne | jaik→jaik (typo-missed, english) |
| test-179 | here follow badk tu nahi diya apne | here follow badk tu nahi diya apne | badk→badk (typo-missed, english) |
| test-183 | apne dost ki favourite picture toh post karo oyur friend armaan | apne dost ki favourite picture toh post karo your friend armaan | oyur→your (typo-wrong-fix, english) |
| test-185 | kingg exactly na yrr koi apne personak life main apne paison kya karta hai humko kya dikat | king exactly na yrr koi apne personal life main apne paison kya karta hai humko kya dikat | kingg→king (wrongly-changed, hinglish) |
| test-190 | humne ibadat rhkha h apne rishte ka naam mohabbat ko toh lgoo n badnaam krdiya | humne ibadat rhkha h apne rishte ka naam mohabbat ko toh lgoo n badnaam krdiya | lgoo→lgoo (typo-missed, english) |
| test-199 | jain saab modiji se phle apne ye photo daal di not fqair | jain saab modiji se phle apne ye photo daal di not fqair | fqair→fqair (typo-missed, english) |
| test-200 | apne masle isliye noi khtm ho rehe kyuki logi ko dusre k masle m jada interest hota hai | apne masle isliye noi khtm ho rehe kyuki logi ko dusre k masle m jada interest hota hai | logi→logi (typo-missed, english) |
| test-201 | hkt toh tum ho bolna pdega but cute bolne k apne maze hai | hkt toh tum ho bolna pdega but cute bolne k apne maze hai | hkt→hkt (typo-missed, english) |
| test-205 | shukla apne camaraderie k saath hi dekhlenaaa jabsidnaazmet likn ki id s mil jaygiii | shukla apne camaraderie k saath hi dekhlenaaa jabsidnaazmet likn ki id s mil jaygiii | likn→likn (typo-missed, english) |
| test-209 | bhai itna pmp aur tension to apne exam ka nahi liya | bhai itna pmp aur tension to apne exam ka nahi liya | pmp→pmp (typo-missed, english) |
| test-226 | bhai apne shahidkapoor upcoming movies box office prediction vidoe kyun nai banaya | bhai apne shahidkapoor upcoming movies box office prediction vidoe kyun nai banaya | vidoe→vidoe (typo-missed, english) |
| test-228 | saini toh main kya karu samjhayo apne papa ko ki yeh sab anti nationalis ka sath chor de | saini toh main kya karu samjhayo apne papa ko ki yeh sab anti nationalis ka sath chor de | nationalis→nationalis (typo-missed, english) |
| test-233 | it s wes asia duniya ko apne nazariye se dekhne ki zaroorat hai | it s wes asia duniya ko apne nazariye se dekhne ki zaroorat hai | wes→wes (typo-missed, english) |
| test-236 | who called thme friends and not han chl apne baap ko mat sikha | who called the friends and not han chl apne baap ko mat sikha | thme→the (typo-wrong-fix, english) |
| test-240 | where is myyy chlture bechara kese apne jutte saaf kar raha hoga | where is my culture bechara kese apne jutte saaf kar raha hoga | myyy→my (wrongly-changed, hinglish) |
| test-242 | tum apne viklage ki video banao zyada gyan na do dhanyawad | tum apne viklage ki video banao zyada gyan na do dhanyawad | viklage→viklage (typo-missed, english) |
| test-254 | aadhi gid apne teamkmate se udvaana is not team work bkl | aadhi God apne teamkmate se udvaana is not team work bkl | gid→God (typo-wrong-fix, english); teamkmate→teamkmate (typo-missed, english) |
| test-255 | ths acutally is apne hi per pe kulhadi marna bolte hai isse | the actually is apne hi per pe kulhadi marna bolte hai isse | ths→the (typo-wrong-fix, english) |
| test-258 | are tum meri wife ho apne sle ka jikr kro | are tum meri wife ho apne sle ka jikr kro | sle→sle (typo-missed, english) |
| test-261 | nice onde saurabh plaese apne balls bhi dikhao please | nice once saurabh please apne balls bhi dikhao please | onde→once (typo-wrong-fix, english) |
| test-263 | do quarrer apne hue match hai ya drinking sessionb | do quarter apne hue match hai ya drinking session | sessionb→session (wrongly-changed, hinglish) |
| test-267 | exactly buyt logon ke to apne agendas h | exactly buyt logon ke to apne agendas h | buyt→buyt (typo-missed, english) |
| test-268 | yudkbh har group mai ek self obssesed insaan hota hai apne groul mai main hun vo | yudkbh har group mai ek self obsessed insaan hota hai apne group mai main hun vo | obssesed→obsessed (wrongly-changed, hinglish) |
| test-269 | no but extraordinary siuations require extraordinary actions itna to apne ligo ko bachaane keliye kar hi sakte tghe | no but extraordinary situations require extraordinary actions itna to apne ligo ko bachaane keliye kar hi sakte the | ligo→ligo (typo-missed, english) |
