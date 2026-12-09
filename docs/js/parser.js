// Reads a guest's message (WhatsApp, Instagram, SMS, e-mail) and pulls out
// the stay dates, the number of guests and the language it is written in.
// Supports Albanian, English, Italian and German. No AI and no network:
// plain rules, so it is fast, free and works offline.

import { makeISO, addDays, nightsBetween, todayISO } from "./dates.js";

// ---------- normalisation ----------
export function normalize(text) {
  return String(text)
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // ë → e, ç → c, ä → a, è → e …
    .replace(/[’']/g, " ")
    .replace(/\s+/g, " ");
}

// ---------- vocabularies ----------
const SQ = (base, extra = []) => [base, base + "i", base + "it", base + "in", ...extra];
const MONTH_FORMS = [
  [...SQ("janar"), "january", "jan", "gennaio", "januar"],
  [...SQ("shkurt"), "february", "feb", "febbraio", "februar"],
  [...SQ("mars"), "march", "mar", "marzo", "marz"],
  [...SQ("prill"), "april", "apr", "aprile"],
  [...SQ("maj"), "may", "maggio", "mai"],
  [...SQ("qershor"), "june", "jun", "giugno", "juni"],
  ["korrik", "korriku", "korrikut", "july", "jul", "luglio", "juli"],
  [...SQ("gusht"), "august", "aug", "agosto"],
  [...SQ("shtator"), "september", "sep", "sept", "settembre"],
  [...SQ("tetor"), "october", "oct", "ottobre", "oktober", "okt"],
  [...SQ("nentor"), "november", "nov", "novembre"],
  [...SQ("dhjetor"), "december", "dec", "dicembre", "dezember", "dez"]
];
const MONTH_INDEX = new Map();
MONTH_FORMS.forEach((forms, i) => forms.forEach(f => MONTH_INDEX.set(f, i + 1)));
const MONTH_RE = "(" + [...MONTH_INDEX.keys()].sort((a, b) => b.length - a.length).join("|") + ")\\b\\.?";

const NUMBER_WORDS = {
  1: ["nje", "one", "a", "an", "uno", "una", "un", "ein", "eine", "einen", "einer"],
  2: ["dy", "two", "due", "zwei", "couple"],
  3: ["tre", "tri", "three", "drei"],
  4: ["kater", "four", "quattro", "vier"],
  5: ["pese", "five", "cinque", "funf", "fuenf"],
  6: ["gjashte", "six", "sei", "sechs"],
  7: ["shtate", "seven", "sette", "sieben"],
  8: ["tete", "eight", "otto", "acht"],
  9: ["nente", "nine", "nove", "neun"],
  10: ["dhjete", "ten", "dieci", "zehn"]
};
const WORD_TO_NUM = new Map();
Object.entries(NUMBER_WORDS).forEach(([n, ws]) => ws.forEach(w => WORD_TO_NUM.set(w, Number(n))));
const NUM_RE = "(\\d{1,2}|" + [...WORD_TO_NUM.keys()].sort((a, b) => b.length - a.length).join("|") + ")";

function toNumber(token) {
  if (/^\d+$/.test(token)) return Number(token);
  return WORD_TO_NUM.get(token) ?? null;
}

const NIGHT_RE = "(?:nights?|net[e]?|netet|nata|naten|notti|notte|nachte|nacht|naechte)";
const WEEK_RE = "(?:weeks?|jave|javen|settimana|settimane|wochen?)";
const CONNECTOR = "\\s*(?:-|–|—|/|to|till|until|through|and|deri(?:\\s+(?:me|ne))?|ne|al|fino\\s+al|a|bis|zum|und)\\s*";
const DAY = "(?<!\\d)(\\d{1,2})(?:st|nd|rd|th|\\.)?";
const YEAR = "(?:\\s*,?\\s*(\\d{4}))?";

const ADULT_WORDS = "adults?|te rritur|adulti|adulto|erwachsene|erwachsener";
const CHILD_WORDS = "kids?|children|child|femije|femij|bambini|bambino|bimbi|ragazzi|kinder|kind|babies|baby";
const PEOPLE_WORDS = "persons?|people|pax|guests?|friends|persona|personat|veta|vete|njerez|shoke|shoqe|persone|ospiti|amici|amiche|personen|freunde|leute";

// ---------- language ----------
const LANG_WORDS = {
  sq: ["pershendetje", "tung", "dhome", "dhoma", "persona", "veta", "deri", "nga", "nete", "faleminderit", "keni", "lire", "jemi", "cmimi", "sa", "kushton", "apartament", "dua", "do", "doja", "me", "per", "femije", "te", "rritur", "naten", "mire"],
  it: ["buongiorno", "buonasera", "salve", "ciao", "camera", "persone", "notti", "dal", "al", "grazie", "disponibile", "disponibilita", "vorrei", "prezzo", "siamo", "adulti", "bambini", "avete", "costo", "per", "di", "una"],
  de: ["hallo", "guten", "tag", "zimmer", "personen", "nachte", "vom", "bis", "danke", "frei", "mochten", "preis", "wir", "sind", "erwachsene", "kinder", "haben", "sie", "ein", "eine", "fur", "ist"],
  en: ["hello", "hi", "room", "people", "nights", "from", "to", "thanks", "thank", "available", "would", "price", "we", "are", "adults", "kids", "children", "do", "you", "have", "for", "the", "is", "much", "how"]
};

export function detectLanguage(text) {
  const words = normalize(text).match(/[a-z]+/g) || [];
  const score = { sq: 0, en: 0, it: 0, de: 0 };
  for (const w of words) for (const lang of Object.keys(LANG_WORDS)) if (LANG_WORDS[lang].includes(w)) score[lang]++;
  // a month name is a strong hint
  for (const w of words) {
    if (/^(janar|shkurt|mars|prill|maj|qershor|korrik|gusht|shtator|tetor|nentor|dhjetor)/.test(w)) score.sq += 2;
    if (/^(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)$/.test(w)) score.it += 2;
    if (/^(januar|februar|marz|juni|juli|oktober|dezember)$/.test(w)) score.de += 2;
  }
  let best = "en";
  for (const lang of ["sq", "it", "de"]) if (score[lang] > score[best]) best = lang;
  return best;
}

// ---------- dates ----------
function resolveYear(month, day, explicitYear, today) {
  if (explicitYear) return makeISO(Number(explicitYear), month, day);
  const year = Number(today.slice(0, 4));
  const iso = makeISO(year, month, day);
  if (iso && iso < today) return makeISO(year + 1, month, day);
  return iso;
}

function range(startISO, endISO) {
  if (!startISO || !endISO) return null;
  if (endISO <= startISO) {
    // "28 Dec – 3 Jan": the end belongs to the next year
    const next = makeISO(Number(endISO.slice(0, 4)) + 1, Number(endISO.slice(5, 7)), Number(endISO.slice(8, 10)));
    if (!next || next <= startISO) return null;
    endISO = next;
  }
  if (nightsBetween(startISO, endISO) > 60) return null;
  return { start: startISO, end: endISO };
}

function findRange(t, today) {
  const m2 = s => MONTH_INDEX.get(s.replace(/\.$/, ""));
  const tries = [
    // 12 july – 3 august / 12 korrik deri me 15 korrik
    [new RegExp(DAY + "\\s*" + MONTH_RE + YEAR + CONNECTOR + DAY + "\\s*" + MONTH_RE + YEAR), m =>
      range(resolveYear(m2(m[2]), +m[1], m[3] || m[6], today), resolveYear(m2(m[5]), +m[4], m[6] || m[3], today))],
    // july 12 – august 3
    [new RegExp(MONTH_RE + "\\s*" + DAY + YEAR + CONNECTOR + MONTH_RE + "\\s*" + DAY + YEAR), m =>
      range(resolveYear(m2(m[1]), +m[2], m[3] || m[6], today), resolveYear(m2(m[4]), +m[5], m[6] || m[3], today))],
    // 12-15 korrik / dal 12 al 15 luglio / vom 12. bis 15. juli
    [new RegExp(DAY + CONNECTOR + DAY + "\\s*(?:of\\s+|te\\s+|i\\s+)?" + MONTH_RE + YEAR), m =>
      range(resolveYear(m2(m[3]), +m[1], m[4], today), resolveYear(m2(m[3]), +m[2], m[4], today))],
    // july 12-15
    [new RegExp(MONTH_RE + "\\s*" + DAY + CONNECTOR + DAY + "(?!\\s*" + NIGHT_RE + ")" + YEAR), m =>
      range(resolveYear(m2(m[1]), +m[2], m[4], today), resolveYear(m2(m[1]), +m[3], m[4], today))],
    // 12/07 – 15/07(/2027)
    [new RegExp("(\\d{1,2})[./](\\d{1,2})(?:[./](\\d{2,4}))?" + CONNECTOR + "(\\d{1,2})[./](\\d{1,2})(?:[./](\\d{2,4}))?"), m => {
      const y = v => (v ? (v.length === 2 ? "20" + v : v) : undefined);
      return range(resolveYear(+m[2], +m[1], y(m[3] || m[6]), today), resolveYear(+m[5], +m[4], y(m[6] || m[3]), today));
    }]
  ];
  for (const [re, build] of tries) {
    const m = t.match(re);
    if (m) {
      const r = build(m);
      if (r) return r;
    }
  }
  return null;
}

function findSingleDates(t, today) {
  const found = [];
  const add = (index, iso) => iso && found.push({ index, iso });
  let m;
  const a = new RegExp(DAY + "\\s*" + MONTH_RE + YEAR, "g");
  while ((m = a.exec(t))) add(m.index, resolveYear(MONTH_INDEX.get(m[2]), +m[1], m[3], today));
  const b = new RegExp(MONTH_RE + "\\s*" + DAY + "(?!\\s*" + NIGHT_RE + ")" + YEAR, "g");
  while ((m = b.exec(t))) add(m.index, resolveYear(MONTH_INDEX.get(m[1]), +m[2], m[3], today));
  const c = /(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?/g;
  while ((m = c.exec(t))) {
    const y = m[3] ? (m[3].length === 2 ? "20" + m[3] : m[3]) : undefined;
    add(m.index, resolveYear(+m[2], +m[1], y, today));
  }
  found.sort((x, y) => x.index - y.index);
  return found.map(f => f.iso);
}

function findNights(t) {
  let m = t.match(new RegExp("\\b" + NUM_RE + "\\s*" + NIGHT_RE + "\\b"));
  if (m) return toNumber(m[1]);
  m = t.match(new RegExp("\\b" + NUM_RE + "\\s*" + WEEK_RE + "\\b"));
  if (m) return toNumber(m[1]) * 7;
  return null;
}

// ---------- guests ----------
function sumMatches(t, words) {
  const re = new RegExp("\\b" + NUM_RE + "\\s*(?:" + words + ")\\b", "g");
  let total = 0, any = false, m;
  while ((m = re.exec(t))) {
    const n = toNumber(m[1]);
    if (n) { total += n; any = true; }
  }
  return any ? total : null;
}

function findGuests(t) {
  const adults = sumMatches(t, ADULT_WORDS);
  const children = sumMatches(t, CHILD_WORDS);
  const people = sumMatches(t, PEOPLE_WORDS);
  const split = (adults || 0) + (children || 0);
  if (people || split) return { total: Math.max(people || 0, split), children: children || 0 };
  const group = t.match(new RegExp("\\b(?:we are|we re|jemi|siamo|wir sind|family of|familje me|familja me|famiglia di|familie mit)\\s+" + NUM_RE + "\\b(?!\\s*(?:" + NIGHT_RE + "))"));
  if (group && toNumber(group[1])) return { total: toNumber(group[1]), children: 0 };
  if (/\b(couple|cift|coppia|paar|me burrin|me gruan|une dhe (?:gruaja|burri|e shoqja|i shoqi)|my wife|my husband|my partner|meine frau|mein mann|mia moglie|mio marito)\b/.test(t)) return { total: 2, children: 0 };
  // "per 2" / "for 3" / "për 4" when not followed by nights or a month
  const m = t.match(new RegExp("\\b(?:for|per|pr)\\s+(\\d{1,2})\\b(?!\\s*(?:" + NIGHT_RE + "|" + MONTH_RE + "|[./]))"));
  if (m && +m[1] > 0 && +m[1] <= 20) return { total: +m[1], children: 0 };
  return null;
}

// ---------- main ----------
export function parseMessage(text, { today = todayISO() } = {}) {
  const t = normalize(text);
  const lang = detectLanguage(text);
  let dates = findRange(t, today);
  const nights = findNights(t);
  if (!dates) {
    const singles = findSingleDates(t, today);
    if (singles.length >= 2 && singles[1] > singles[0]) dates = range(singles[0], singles[1]);
    else if (singles.length >= 1 && nights) dates = { start: singles[0], end: addDays(singles[0], nights) };
    else if (singles.length === 1) dates = { start: singles[0], end: null };
  }
  if (!dates) {
    const rel = t.match(/\b(sonte|tonight|stasera|heute abend|heute nacht|neser|tomorrow|domani|morgen)\b/);
    if (rel) {
      const start = /^(neser|tomorrow|domani|morgen)$/.test(rel[1]) ? addDays(today, 1) : today;
      const tonight = start === today;
      dates = { start, end: nights ? addDays(start, nights) : tonight ? addDays(start, 1) : null };
    }
  }
  const guests = findGuests(t);
  const missing = [];
  if (!dates || !dates.start) missing.push("dates");
  else if (!dates.end) missing.push("checkout");
  if (!guests) missing.push("guests");
  return {
    lang,
    start: dates?.start ?? null,
    end: dates?.end ?? null,
    nights: dates?.start && dates?.end ? nightsBetween(dates.start, dates.end) : null,
    guests: guests?.total ?? null,
    children: guests?.children ?? 0,
    missing
  };
}
