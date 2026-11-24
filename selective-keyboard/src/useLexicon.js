import { useCallback, useMemo, useState } from 'react';
import { loadPersonal, savePersonal, loadCounts, saveCounts, loadContacts, saveContacts, contactWordSet } from './store.js';
import { isEnglish } from './engine/dictionary.js';

// Personal word history + contacts shared by the whole app.
export function useLexicon({ persist = true } = {}) {
  const [personal, setPersonal] = useState(() => (persist ? loadPersonal() : new Map()));
  const [, setCounts] = useState(() => (persist ? loadCounts() : {}));
  const [contacts, setContactsState] = useState(loadContacts);

  const commitPersonal = (m) => {
    setPersonal(m);
    if (persist) savePersonal(m);
  };

  const learn = useCallback((word, why) => {
    const lw = word.toLowerCase().replace(/'s$/, '');
    setPersonal((prev) => {
      const m = new Map(prev);
      m.set(lw, why);
      if (persist) savePersonal(m);
      return m;
    });
  }, [persist]);

  // Called on send: OOV words the user kept twice become part of their history.
  const observeSent = useCallback((tokens) => {
    setCounts((prev) => {
      const c = { ...prev };
      const newly = [];
      for (const t of tokens) {
        if (!t.display || !/^[a-z']+$/i.test(t.display) || isEnglish(t.display)) continue;
        if (!['protected', 'kept', 'reverted', 'flagged', 'plain'].includes(t.status)) continue;
        const lw = t.display.toLowerCase().replace(/'s$/, '');
        c[lw] = (c[lw] || 0) + 1;
        if (c[lw] >= 2) newly.push(lw);
      }
      if (persist) saveCounts(c);
      if (newly.length) {
        setPersonal((p) => {
          const m = new Map(p);
          newly.forEach((w) => !m.has(w) && m.set(w, 'history'));
          if (persist) savePersonal(m);
          return m;
        });
      }
      return c;
    });
  }, [persist]);

  const forget = (w) => {
    const m = new Map(personal);
    m.delete(w);
    commitPersonal(m);
  };
  const clearPersonal = () => {
    commitPersonal(new Map());
    setCounts({});
    if (persist) saveCounts({});
  };
  const setContacts = (list) => {
    setContactsState(list);
    saveContacts(list);
  };
  const contactSet = useMemo(() => contactWordSet(contacts), [contacts]);

  return { personal, learn, observeSent, forget, clearPersonal, contacts, setContacts, contactSet };
}
