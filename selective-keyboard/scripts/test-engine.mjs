import { createServer } from 'vite';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { selectiveDecide, standardDecide } = await server.ssrLoadModule('/src/engine/autocorrect.js');
const contacts = new Set(['gauri','chabukswar','aarav','mehta','priyanka','deshpande','rohan','kulkarni','ninad','joshi','sofia','martinez','xiomara']);
const cases = process.argv.slice(2).length ? process.argv.slice(2) : [
  'teh|', 'becuase|', 'recieve|', 'helo|', 'tommorow|', 'wnat|', 'thnks|', 'definately|', 'adress|', 'meting|', 'goign|', 'freind|','abuot|','whta|','dont|','plz|',
  'kya|', 'yaar|', 'nahi|', 'accha|', 'karenge|kal hum', 'jaayenge|hum sab', 'bolna|usko', 'haina|', 'pakka|',
  'trabajando|estoy', 'quiero|yo', 'manana|nos vemos', 'chido|', 'oye|',
  'Ninad|hey', 'Chinmay|meet', 'Tanmay|meet', 'Ishaan|call', 'Kshitij|with', 'Vedant|tell', 'Bhagyashree|with',
  'Gauri|', 'Xiomara|', 'Kulkarni|ask', 'Chabukswar|', 'Saoirse|with', 'Gautam|ask',
];
for (const c of cases) {
  const [w, prev] = c.split('|');
  const ctx = { prevWords: prev ? prev.split(' ') : ['so','i','think'], sentenceStart: !prev, contacts, personal: new Map() };
  const s = selectiveDecide(w, ctx); const st = standardDecide(w);
  console.log(w.padEnd(13), 'STD→', st.output.padEnd(12), 'SEL→', s.action.padEnd(8), s.output.padEnd(12), s.score?.toFixed(1), s.signals.map(x=>`${x.id}:${x.weight.toFixed(1)}`).join(' '));
}
await server.close();
