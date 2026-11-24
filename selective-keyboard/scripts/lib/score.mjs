// Shared word-level scoring used by the browser e2e test and the offline benchmark.
export const words = (s) => s.split(/\s+/).filter(Boolean);
export const norm = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z']/g, '');

/**
 * Compare typed / intended / output word by word.
 * kinds: optional array of word kinds (english | name | hinglish | spanish | other); otherwise kindOf(word) is used.
 */
export function scoreSentence({ typed, intended, output, kinds, kindOf }) {
  const tw = words(typed);
  const iw = words(intended);
  const ow = words(output);
  const result = iw.map((iWord, k) => {
    const t = norm(tw[k] ?? '');
    const i = norm(iWord);
    const o = norm(ow[k] ?? '');
    const isTypo = t !== i;
    const kind = kinds ? kinds[k] : kindOf(iWord, i);
    let outcome;
    if (isTypo) outcome = o === i ? 'typo-fixed' : o === t ? 'typo-missed' : 'typo-wrong-fix';
    else outcome = o === i ? 'kept' : 'wrongly-changed';
    return { typed: tw[k], intended: iWord, output: ow[k] ?? '', kind, outcome };
  });
  const exact = ow.length === iw.length && result.every((w) => w.outcome === 'kept' || w.outcome === 'typo-fixed');
  return { words: result, exact, wordCountOk: ow.length === iw.length };
}

const pct = (a, b) => (b ? (100 * a) / b : NaN);

export function summarize(rows) {
  const ws = rows.flatMap((r) => r.words);
  const typos = ws.filter((w) => w.outcome.startsWith('typo'));
  const intentional = ws.filter((w) => !w.outcome.startsWith('typo') && w.kind !== 'english');
  const english = ws.filter((w) => !w.outcome.startsWith('typo') && w.kind === 'english');
  const fixed = typos.filter((w) => w.outcome === 'typo-fixed').length;
  const wrongChanged = intentional.filter((w) => w.outcome === 'wrongly-changed').length + english.filter((w) => w.outcome === 'wrongly-changed').length;
  const touched = fixed + typos.filter((w) => w.outcome === 'typo-wrong-fix').length + wrongChanged; // words the system changed
  const precision = pct(fixed, touched);
  const recall = pct(fixed, typos.length);
  return {
    sentences: rows.length,
    exact: pct(rows.filter((r) => r.exact).length, rows.length),
    typos: typos.length,
    typoFixed: recall,
    typoWrongFix: typos.filter((w) => w.outcome === 'typo-wrong-fix').length,
    intentional: intentional.length,
    intentionalKept: pct(intentional.filter((w) => w.outcome === 'kept').length, intentional.length),
    wronglyChanged: wrongChanged,
    precision,
    f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0,
    byKind: Object.fromEntries(['name', 'hinglish', 'spanish', 'other'].map((k) => {
      const kw = intentional.filter((w) => w.kind === k);
      return [k, { n: kw.length, kept: pct(kw.filter((w) => w.outcome === 'kept').length, kw.length) }];
    })),
  };
}

export const fmt = (x) => (Number.isFinite(x) ? `${x.toFixed(1)}%` : '–');
