// Date helpers. Dates are plain "YYYY-MM-DD" strings in UTC, so there are
// no time-zone surprises when a booking crosses midnight or daylight saving.

const DAY = 86400000;

export function toISO(date) {
  return date.toISOString().slice(0, 10);
}

export function fromISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function makeISO(year, month, day) {
  // month is 1-12. Returns null for impossible dates such as 31 June.
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return toISO(d);
}

export function addDays(iso, n) {
  return toISO(new Date(fromISO(iso).getTime() + n * DAY));
}

export function nightsBetween(startISO, endISO) {
  return Math.round((fromISO(endISO) - fromISO(startISO)) / DAY);
}

export function todayISO(now = new Date()) {
  return toISO(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

// Month names are written out here instead of using Intl, because some
// browsers ship without Albanian locale data and would fall back to English.
const MONTHS = {
  sq: ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  it: ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"],
  de: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]
};

export function monthName(month, lang = "en") {
  return (MONTHS[lang] || MONTHS.en)[month - 1];
}

export function formatDate(iso, lang = "en") {
  const [, m, d] = iso.split("-").map(Number);
  return lang === "de" ? `${d}. ${monthName(m, lang)}` : `${d} ${monthName(m, lang)}`;
}
