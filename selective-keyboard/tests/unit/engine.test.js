// Unit tests for the engine building blocks.  npm test
import { describe, it, expect } from 'vitest';
import { typoDistance, levenshtein, matchCase, keysAdjacent, isEnglish, corrections } from '../../src/engine/dictionary.js';
import { isTypoPattern, extractFeatures } from '../../src/engine/features.js';
import { decide } from '../../src/engine/autocorrect.js';
import { processSentence } from '../../src/engine/pipeline.js';
import { scoreSentence, summarize } from '../../scripts/lib/score.mjs';

describe('dictionary', () => {
  it('knows common words, proper nouns and contractions', () => {
    for (const w of ['the', 'christmas', 'monday', "don't", 'whatsapp']) expect(isEnglish(w)).toBe(true);
    expect(isEnglish('gauri')).toBe(false);
  });
  it('keyboard adjacency', () => {
    expect(keysAdjacent('q', 'w')).toBe(true);
    expect(keysAdjacent('q', 'p')).toBe(false);
  });
  it('typo distance is cheaper for slips than for arbitrary edits', () => {
    expect(typoDistance('teh', 'the')).toBeLessThan(typoDistance('tqx', 'the'));
    expect(levenshtein('teh', 'the')).toBe(1); // transposition counts once
  });
  it('matchCase keeps proper-noun casing', () => {
    expect(matchCase('christms', 'christmas')).toBe('Christmas');
    expect(matchCase('Teh', 'the')).toBe('The');
    expect(matchCase('TEH', 'the')).toBe('THE');
  });
  it('finds the intended word for classic typos', () => {
    expect(corrections('becuase', 1)[0].word).toBe('because');
    expect(corrections('definately', 1)[0].word).toBe('definitely');
  });
});

describe('features', () => {
  it('recognises slip patterns', () => {
    expect(isTypoPattern('teh', 'the')).toBe('swapped letters');
    expect(isTypoPattern('tired', 'tires')).toBeTruthy();
    expect(isTypoPattern('tomorow', 'tomorrow')).toBeTruthy();
  });
  it('contacts are a hard protection', () => {
    const f = extractFeatures('Ninad', { contacts: new Set(['ninad']), prevWords: ['hey'] });
    expect(f.hard?.id).toBe('contact');
  });
});

describe('decisions', () => {
  const ctx = { prevWords: ['i', 'think'], sentenceStart: false };
  it('standard autocorrect changes names and Hinglish', () => {
    expect(decide('standard', 'yaar', ctx).output).not.toBe('yaar');
  });
  it('selective keeps Hinglish and names, fixes typos', () => {
    expect(decide('selective', 'yaar', { ...ctx, prevWords: ['kya', 'hai'] }).output).toBe('yaar');
    expect(decide('selective', 'Chinmay', { ...ctx, prevWords: ['to'] }).output).toBe('Chinmay');
    expect(decide('selective', 'becuase', ctx).output).toBe('because');
  });
  it('off never changes a word', () => {
    expect(decide('off', 'becuase', ctx).output).toBe('becuase');
  });
  it('selective decisions carry a calibrated probability', () => {
    const d = decide('selective', 'becuase', ctx);
    expect(d.p).toBeGreaterThan(0.5);
    expect(d.p).toBeLessThanOrEqual(1);
  });
});

describe('pipeline', () => {
  it('processes the original bug report sentence', () => {
    const { text } = processSentence('selective', 'kaal arraha haina bhai christms festivall subah');
    expect(text).toBe('kaal arraha haina bhai Christmas festival subah');
  });
  it('keeps punctuation in place', () => {
    expect(processSentence('off', 'hi, how r u?').text).toBe('hi, how r u?');
  });
});

describe('scoring', () => {
  it('classifies word outcomes', () => {
    const r = scoreSentence({ typed: 'teh Gauri yaar', intended: 'the Gauri yaar', output: 'the Guard year', kindOf: (o) => (/^[A-Z]/.test(o) ? 'name' : o === 'the' ? 'english' : 'hinglish') });
    expect(r.words.map((w) => w.outcome)).toEqual(['typo-fixed', 'wrongly-changed', 'wrongly-changed']);
    const s = summarize([r]);
    expect(s.typoFixed).toBe(100);
    expect(s.wronglyChanged).toBe(2);
  });
});

describe('safety', () => {
  it('never offers a slur or profanity as a correction', () => {
    for (const w of ['nitya', 'niggs', 'fuk', 'shitt']) {
      for (const c of corrections(w, 5)) expect(['nigga', 'nigger', 'fuck', 'shit']).not.toContain(c.word);
    }
    expect(decide('standard', 'nitya', { prevWords: ['call'] }).output).not.toMatch(/nig/);
  });
});
