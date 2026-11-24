// Builds src/data/english.json: { word: frequency } from SCOWL (size<=50) + OpenSubtitles frequencies.
const fs = require('fs');
const path = require('path');
const wl = path.join(__dirname, '../node_modules/wordlist-english');
const vocab = new Set();
for (const t of [10, 20, 35, 40, 50])
  for (const v of ['english', 'american', 'british', 'canadian', 'australian'])
    for (const w of require(`${wl}/${v}-words-${t}.json`)) if (/^[a-z]+$/.test(w)) vocab.add(w);
const contractions = `don't can't won't isn't aren't wasn't weren't i'm i've i'll i'd you're you've you'll you'd he's she's it's we're we've we'll they're they've they'll that's there's what's let's didn't doesn't couldn't shouldn't wouldn't haven't hasn't hadn't who's here's where's how's ain't y'all`.split(' ');
contractions.forEach((w) => vocab.add(w));
const freq = {};
for (const line of fs.readFileSync(path.join(__dirname, 'en_50k.txt'), 'utf8').split('\n')) {
  const [w, c] = line.trim().split(' ');
  if (w && vocab.has(w)) freq[w] = Number(c);
}
// Modern everyday words
const modern = new Set();
for (const line of fs.readFileSync(path.join(__dirname, 'modern-words.txt'), 'utf8').split('\n')) {
  if (line.startsWith('#')) continue;
  for (const w of line.split(/\s+/).filter(Boolean)) { modern.add(w); vocab.add(w); }
}
// Proper nouns (lowercased into the vocabulary; canonical casing saved separately)
const proper = {};
for (const line of fs.readFileSync(path.join(__dirname, 'proper-nouns.txt'), 'utf8').split('\n')) {
  if (line.startsWith('#')) continue;
  for (const w of line.split(/\s+/).filter(Boolean)) {
    const lw = w.toLowerCase();
    proper[lw] = w;
    vocab.add(lw);
  }
}
for (const line of fs.readFileSync(path.join(__dirname, 'en_50k.txt'), 'utf8').split('\n')) {
  const [w, c] = line.trim().split(' ');
  if (w && proper[w] && !freq[w]) freq[w] = Number(c);
}
const out = {};
for (const w of vocab) out[w] = freq[w] || (contractions.includes(w) ? 500000 : proper[w] ? 20000 : modern.has(w) ? 20000 : 1);
fs.writeFileSync(path.join(__dirname, '../src/data/english.json'), JSON.stringify(out));
fs.writeFileSync(path.join(__dirname, '../src/data/proper.json'), JSON.stringify(proper));
console.log('words:', vocab.size, 'proper nouns:', Object.keys(proper).length);
