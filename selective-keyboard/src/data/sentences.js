// Three balanced stimulus sets. Each has 2 Hinglish, 2 Spanglish and 2 English sentences,
// and every sentence contains at least one name or code-switched word that autocorrect could damage.
// Names are a mix of saved contacts (Rohan, Priyanka, Sofia...) and non-contacts (Chinmay, Diego...).
export const SENTENCE_SETS = {
  A: [
    'hey Rohan kal ka plan kya hai yaar',
    'mujhe nahi pata where Aarav kept the keys',
    'estoy tired pero I will call Sofia later',
    'vamos to the party with Diego this weekend',
    'Priyanka said the meeting starts at five',
    'can you send the notes to Chinmay tonight',
  ],
  B: [
    'Ninad bhai accha hua you came early',
    'chalo let us meet near the library at four',
    'mi mama made tamales for everyone today',
    'oye Alejandro que pasa with the project',
    'please remind Xiomara about the dinner',
    'I think Vedant already booked the tickets',
  ],
  C: [
    'Tanmay kal class mein nahi aayega',
    'theek hai I will finish it by tomorrow',
    'no se if Ximena is coming to the game',
    'gracias Carlos the food was really good',
    'thanks Mrunal for helping me with the report',
    'Siobhan wants to grab coffee after work',
  ],
};

export const PRACTICE = 'hello this is a short practice sentence';

// All 6 orderings of the 3 conditions — participant n uses ORDERS[n % 6] (full counterbalancing).
export const ORDERS = [
  ['off', 'standard', 'selective'],
  ['standard', 'selective', 'off'],
  ['selective', 'off', 'standard'],
  ['off', 'selective', 'standard'],
  ['standard', 'off', 'selective'],
  ['selective', 'standard', 'off'],
];

export const SURVEY = [
  { id: 'fixTypos', text: 'The keyboard fixed my typing mistakes.' },
  { id: 'leftAlone', text: 'The keyboard left my names and non-English words alone.' },
  { id: 'trust', text: 'I trusted the keyboard to type what I meant.' },
  { id: 'control', text: 'I felt in control of the final text.' },
  { id: 'effort', text: 'Fixing the keyboard’s mistakes took a lot of effort.', reverse: true },
];
