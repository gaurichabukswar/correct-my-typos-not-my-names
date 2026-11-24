// localStorage-backed persistence (personal lexicon, contacts, study sessions).
import { DEFAULT_CONTACTS } from './data/lexicons.js';

const K = { personal: 'sak.personal', counts: 'sak.counts', contacts: 'sak.contacts', sessions: 'sak.sessions' };

function read(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

// ---- personal lexicon: Map<lowercase word, 'undo' | 'history'>
export const loadPersonal = () => new Map(Object.entries(read(K.personal, {})));
export const savePersonal = (map) => write(K.personal, Object.fromEntries(map));
export const loadCounts = () => read(K.counts, {});
export const saveCounts = (c) => write(K.counts, c);

// ---- contacts
export const loadContacts = () => read(K.contacts, DEFAULT_CONTACTS);
export const saveContacts = (list) => write(K.contacts, list);
export const contactWordSet = (list) =>
  new Set(list.flatMap((n) => n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[\s-]+/)).map((w) => w.replace(/'s$/, '')).filter(Boolean));

// ---- study sessions
export const loadSessions = () => read(K.sessions, []);
export function saveSession(session) {
  const all = loadSessions().filter((s) => s.id !== session.id);
  all.push(session);
  write(K.sessions, all);
}
export const deleteSessions = () => write(K.sessions, []);
export const replaceSessions = (list) => write(K.sessions, list);
