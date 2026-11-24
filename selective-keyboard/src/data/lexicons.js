// Code-mixed lexicons, name gazetteer and demo contacts.
// All entries are lowercase, ASCII (keyboards here don't type diacritics).

const split = (s) => s.trim().split(/\s+/).map((w) => w.toLowerCase());

// Romanized Hindi (Hinglish) — common words + frequent spelling variants.
export const HINGLISH = new Set(split(`
  ka ki ke ko se ne pe mein bhi hi na nahin wala wali wale kya kyaa kyu kyun kyunki kyuki kaise kaisa kaisi kaun kab kahan kaha kidhar idhar udhar yahan wahan
  hai hain hu hoon hun tha thi the tho hoga hogi honge hua hui hue ho raha rahi rahe rha rhi
  nahi nahin nhi mat haan ha haa ji jee accha acha achha achchha theek thik thk sahi galat
  yaar yar bhai bhaiya didi behen dost mummy papa maa beta beti chacha mama nani dadi
  chalo chal chalte chaliye jao jaa ja jaana jana aao aaja aaja aana ana karo kar karna karke karenge karega karegi karta karti
  kiya kiye kiyaa diya diye dena dedo lena lelo lo le dekho dekh dekha dekhna suno sun suna bolo bol bola bata batao bataya
  samjha samjhe samajh pata pta malum maloom lagta lagti laga lagega chahiye chahie chahta chahti
  mera meri mere tera teri tere uska uski uske unka unki unke hamara hamari humara tumhara tumhari apna apni apne
  mai mein mujhe mujhko tujhe tum tu aap hum ham woh wo vo yeh ye ve unko usko isko inko kisi koi kuch kuchh sab sabko
  aur ya lekin par phir fir bhi toh sirf bas bilkul shayad zaroor jaroor abhi kabhi jab tab agar warna isliye
  bahut bohot bahot bohat zyada jyada kam thoda thodi thode bada badi bade chota choti chote naya nayi purana
  kal aaj parso subah shaam sham raat din hafta mahina saal waqt time pe pehle baad jaldi der
  khana khaana paani pani chai doodh roti sabzi dal chawal mithai nashta
  ghar kamra bazaar dukaan gaadi gadi paisa paise rupaye kaam naukri padhai kitaab
  pyaar pyar dil dimaag khush khushi dukh pareshan tension mast bindaas jhakaas zabardast ekdum
  arey arre are re oye haye hayy wah waah shabash chup bakwaas pagal bewakoof
  shukriya dhanyavaad namaste namaskar alvida milte milenge mil gaya gayi gaye aaya aayi aaye
  hoga sakta sakti sakte paaya pao rakh rakho rakha baith baitho utho uth
  ek do teen char paanch chhe saat aath nau das sau hazaar lakh crore
  matlab yaani waise vaise aise jaise kitna kitni kitne itna itni utna jitna
  zindagi duniya log logon insaan baat baatein kahani sawaal jawab
  pakka pukka chakkar jugaad dhamaal masti fikar fikr chinta
`));

// Common Spanish words (Spanglish code-switching).
export const SPANISH = new Set(split(`
  que qué porque pero como cuando donde quien cual cuanto muy mucho mucha muchos muchas poco poca
  hola adios gracias porfa favor perdon lo siento claro bueno buena buenos buenas malo mala
  si sí no nada nadie algo alguien siempre nunca tambien también ahora luego despues antes hoy manana ayer
  yo tu usted el ella nosotros ellos ellas mi mis tus su sus nuestro nuestra mio tuyo
  es son esta estoy estas estamos estan soy eres somos fue era tengo tienes tiene tenemos tienen
  voy vas vamos van ir hacer hago haces hace hacemos quiero quieres quiere puedo puedes puede
  necesito sabes sabe se dice dijo digo vengo viene venir llegar llego salir sale comer comida
  casa familia mama mamá papa papá hermano hermana abuela abuelo tia tio primo prima hijo hija amigo amiga amigos novio novia
  trabajo escuela dinero tiempo dia dias noche tarde semana mes ano año fiesta cerveza agua cafe
  bonito bonita lindo linda guapo guapa feo grande pequeno chiquito chiquita rapido despacio
  vale pues oye mira ay ojala ojalá chido chévere chevere padre neta wey güey guey mijo mija
  entonces todavia todo toda todos todas otro otra mismo misma cosa cosas gente mundo vida
  feliz triste cansado cansada enojado contento loco loca
  besos abrazo abrazos carino cariño amor corazon corazón querido querida
  uno dos tres cuatro cinco seis siete ocho nueve diez
  para por con sin sobre entre hasta desde hacia contra segun
  del los las una unos unas este ese aquel estos esos esa eso esto
  vez veces hora horas minuto minutos rato ratito
  pasa paso pasar hablar habla hablo hablamos trabajar trabaja trabajo cocinar cocina sabes mande verdad listo lista ahorita orale andale chamba
`).map((w) => w.normalize('NFD').replace(/[̀-ͯ]/g, '')));

// Name gazetteer (first names common in South Asian, Hispanic and other communities).
export const NAMES = new Set(split(`
  gauri aarav aditya aditi akash ananya anjali arjun aryan ayesha deepak devika diya gaurav ishaan ishita
  kavya krishna lakshmi meera mihir neha nikhil nisha pooja pranav priya priyanka rahul raj rajesh rohan
  sachin sanjay saanvi shreya siddharth sneha sunil tanvi varun vihaan vikram yash zara aditi omkar
  chinmay tejas sai swara mrunal ketaki aniket ninad parth riya shruti vaishnavi apurva
  alejandro alejandra carlos carmen diego elena fernando gabriela guadalupe javier jimena jose juan
  lucia luis manuel mariana mateo miguel paola pablo rafael ramon rosa santiago sofia valentina ximena
  xiomara yesenia marisol esperanza dolores catalina joaquin
  siobhan niamh saoirse oisin aoife wei mei jun hiroshi yuki kenji minh thao nguyen oluwaseun chidi ngozi
  kwame amara fatima aisha omar yusuf hamza zainab
`));

// Demo address book — the "contacts" signal in the selective engine.
export const DEFAULT_CONTACTS = [
  'Gauri Chabukswar',
  'Aarav Mehta',
  'Priyanka Deshpande',
  'Rohan Kulkarni',
  'Ninad Joshi',
  'Sofia Martinez',
  'Alejandro Gutierrez',
  'Xiomara Reyes',
  'Siobhan O\'Neill',
  'Oluwaseun Adeyemi',
  'Mrunal Patwardhan',
];

// Informal / chat words people type on purpose.
export const SLANG = new Set(split(`
  plz pls lol lmao omg btw idk tbh imo imho brb ttyl np thx ty ur u r k kk ok okk okie gonna wanna gotta
  lemme gimme dunno ya yep yup nope nah haha hahaha hehe hmm hmmm ugh yay woah wow bday asap fyi tmrw tmr
  bc cuz coz srsly rn ikr smh fr ngl irl dm dms
`));
