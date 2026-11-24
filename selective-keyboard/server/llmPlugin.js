/* global process */
// Vite plugin: a tiny server-side endpoint that lets the keyboard ask Claude about uncertain words.
// The API key is read from .env.local on the laptop and never sent to the browser.
import Anthropic from '@anthropic-ai/sdk';

const SYSTEM = `You are the sentence-context stage of a mobile keyboard's selective autocorrect.
The user is typing a casual chat message. It may mix English with romanized Hindi (Hinglish), Spanish, or other languages, and may contain personal names, nicknames, slang and abbreviations.

You get the message with ONE target word marked like [[this]], plus the local engine's suggested correction (if any).
Decide whether the target word is:
- an accidental typing slip that should be corrected (verdict "correct", with the intended English word in "correction"), or
- an intentional word that must be kept exactly as typed (verdict "keep"): a name, a Hinglish/Spanish/other-language word, slang, an abbreviation, a brand.

Use the whole sentence, including words after the target. Respect the user's language mix: a word that is valid romanized Hindi or Spanish in context is intentional even if it looks like an English typo.
Only correct when it is clearly a slip; when in doubt, keep. The correction must preserve the user's capitalization style.
Give a short reason (max 12 words).`;

const SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['correct', 'keep'] },
    correction: { type: 'string', description: 'Intended word if verdict is correct, otherwise the word as typed' },
    category: { type: 'string', enum: ['typo', 'name', 'hinglish', 'spanish', 'other-language', 'slang', 'other'] },
    confidence: { type: 'number', description: '0 to 1' },
    reason: { type: 'string' },
  },
  required: ['verdict', 'correction', 'category', 'confidence', 'reason'],
  additionalProperties: false,
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => {
      data += c;
      if (data.length > 20000) reject(new Error('too large'));
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(obj));
}

export default function llmPlugin(env) {
  const apiKey = env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY;
  const model = env.CLAUDE_MODEL || 'claude-opus-5-5';
  const effort = env.CLAUDE_EFFORT || 'low';
  const client = apiKey ? new Anthropic({ apiKey, timeout: 20000, maxRetries: 1 }) : null;
  const cache = new Map();

  async function judge({ message, word, index, candidate }) {
    const key = JSON.stringify([message, word, index, candidate]);
    if (cache.has(key)) return { ...cache.get(key), cached: true };
    const words = message.split(/(\s+)/);
    // mark the index-th word (index counts non-space tokens)
    let n = -1;
    const marked = words.map((w) => (/\S/.test(w) && ++n === index ? w.replace(word, `[[${word}]]`) : w)).join('');
    const started = Date.now();
    const response = await client.beta.messages.create({
      model,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      output_config: { effort, format: { type: 'json_schema', schema: SCHEMA } },
      messages: [
        {
          role: 'user',
          content: `Message: ${marked}\nTarget word: ${word}\nLocal engine's suggested correction: ${candidate || '(none)'}`,
        },
      ],
    });
    if (response.stop_reason === 'refusal') throw new Error('refused');
    const text = response.content.find((b) => b.type === 'text')?.text;
    if (!text) throw new Error(`no text (stop_reason ${response.stop_reason})`);
    const out = { ...JSON.parse(text), model: response.model, ms: Date.now() - started };
    cache.set(key, out);
    if (cache.size > 1000) cache.clear();
    return out;
  }

  const middleware = async (req, res, next) => {
    if (!req.url?.startsWith('/api/llm/')) return next();
    try {
      if (req.url.startsWith('/api/llm/status')) {
        return send(res, 200, { enabled: !!client, model });
      }
      if (req.url.startsWith('/api/llm/judge') && req.method === 'POST') {
        if (!client) return send(res, 503, { error: 'No ANTHROPIC_API_KEY in .env.local' });
        const body = JSON.parse(await readBody(req));
        if (typeof body.message !== 'string' || typeof body.word !== 'string') return send(res, 400, { error: 'bad request' });
        return send(res, 200, await judge(body));
      }
      return send(res, 404, { error: 'not found' });
    } catch (err) {
      const status = err instanceof Anthropic.AuthenticationError ? 401 : err instanceof Anthropic.RateLimitError ? 429 : err instanceof Anthropic.APIError ? err.status || 502 : 500;
      console.error('[llm]', status, err.message);
      return send(res, status, { error: err.message });
    }
  };

  return {
    name: 'selective-keyboard-llm',
    configureServer(server) {
      server.middlewares.use(middleware);
      server.config.logger.info(client ? `  ➜  Claude context stage: ON (${model}, effort ${effort})` : '  ➜  Claude context stage: OFF (add ANTHROPIC_API_KEY to .env.local)');
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
