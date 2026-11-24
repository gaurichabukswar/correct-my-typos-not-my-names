import { createServer } from 'vite';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { detectLanguage } = await server.ssrLoadModule('/src/engine/language.js');
for (const w of process.argv.slice(2)) { const d = detectLanguage(w); console.log(w.padEnd(12), d.lang, d.margin.toFixed(2)); }
await server.close();
