// Writes the answer to the guest, in the guest's own language.

import { formatDate, nightsBetween } from "./dates.js";

const T = {
  sq: {
    hello: "Përshëndetje",
    available: (p) => `Po, kemi ${p.room} të lirë nga ${p.from} deri më ${p.to} (${p.nights} ${p.nights === 1 ? "natë" : "netë"}) për ${p.guests} ${p.guests === 1 ? "person" : "persona"}.`,
    price: (p) => `Çmimi është ${p.perNight} për natë, gjithsej ${p.total}.`,
    confirm: "Dëshironi ta konfirmojmë rezervimin?",
    booked: (p) => `Na vjen keq, nga ${p.from} deri më ${p.to} jemi të zënë.`,
    alt: "Kemi vend në këto data:",
    altLine: (p) => `• ${p.from} – ${p.to}: ${p.room}, gjithsej ${p.total}`,
    altAsk: "A ju përshtatet ndonjë prej tyre?",
    noAlt: "Për fat të keq nuk kemi vend as në ditët përreth. Ju falënderojmë për interesin!",
    tooMany: (p) => `Dhoma jonë më e madhe është për ${p.biggest} persona. Mund t'ju ofrojmë dy dhoma nëse ju përshtatet.`,
    askDates: "Na tregoni ju lutem datat e mbërritjes dhe të largimit.",
    askCheckout: (p) => `Mbërritja më ${p.from} – deri kur do të qëndroni?`,
    askGuests: "Sa persona do të jeni?",
    thanks: "Faleminderit!"
  },
  en: {
    hello: "Hello",
    available: (p) => `Yes, we have the ${p.room} available from ${p.from} to ${p.to} (${p.nights} ${p.nights === 1 ? "night" : "nights"}) for ${p.guests} ${p.guests === 1 ? "guest" : "guests"}.`,
    price: (p) => `The price is ${p.perNight} per night, ${p.total} in total.`,
    confirm: "Would you like us to confirm the booking?",
    booked: (p) => `Sorry, we are fully booked from ${p.from} to ${p.to}.`,
    alt: "We do have availability on these dates:",
    altLine: (p) => `• ${p.from} – ${p.to}: ${p.room}, ${p.total} in total`,
    altAsk: "Would one of these work for you?",
    noAlt: "Unfortunately we have no availability around those dates either. Thank you for your interest!",
    tooMany: (p) => `Our largest room sleeps ${p.biggest}. We could offer two rooms if that works for you.`,
    askDates: "Could you tell us your arrival and departure dates, please?",
    askCheckout: (p) => `Arrival on ${p.from} – how long would you like to stay?`,
    askGuests: "How many guests will you be?",
    thanks: "Thank you!"
  },
  it: {
    hello: "Buongiorno",
    available: (p) => `Sì, abbiamo ${p.room} disponibile dal ${p.from} al ${p.to} (${p.nights} ${p.nights === 1 ? "notte" : "notti"}) per ${p.guests} ${p.guests === 1 ? "persona" : "persone"}.`,
    price: (p) => `Il prezzo è ${p.perNight} a notte, ${p.total} in totale.`,
    confirm: "Desidera che confermiamo la prenotazione?",
    booked: (p) => `Ci dispiace, dal ${p.from} al ${p.to} siamo al completo.`,
    alt: "Abbiamo disponibilità in queste date:",
    altLine: (p) => `• ${p.from} – ${p.to}: ${p.room}, ${p.total} in totale`,
    altAsk: "Una di queste date le andrebbe bene?",
    noAlt: "Purtroppo non abbiamo disponibilità neanche nei giorni vicini. Grazie per l'interesse!",
    tooMany: (p) => `La nostra camera più grande ospita ${p.biggest} persone. Possiamo offrirle due camere, se le va bene.`,
    askDates: "Potrebbe indicarci le date di arrivo e di partenza?",
    askCheckout: (p) => `Arrivo il ${p.from} – fino a quando desidera restare?`,
    askGuests: "In quante persone sarete?",
    thanks: "Grazie!"
  },
  de: {
    hello: "Hallo",
    available: (p) => `Ja, ${p.room} ist vom ${p.from} bis ${p.to} (${p.nights} ${p.nights === 1 ? "Nacht" : "Nächte"}) für ${p.guests} ${p.guests === 1 ? "Person" : "Personen"} frei.`,
    price: (p) => `Der Preis beträgt ${p.perNight} pro Nacht, insgesamt ${p.total}.`,
    confirm: "Sollen wir die Buchung bestätigen?",
    booked: (p) => `Leider sind wir vom ${p.from} bis ${p.to} ausgebucht.`,
    alt: "An diesen Terminen hätten wir frei:",
    altLine: (p) => `• ${p.from} – ${p.to}: ${p.room}, insgesamt ${p.total}`,
    altAsk: "Passt Ihnen einer dieser Termine?",
    noAlt: "Leider haben wir auch an den Tagen davor und danach nichts frei. Vielen Dank für Ihr Interesse!",
    tooMany: (p) => `Unser größtes Zimmer ist für ${p.biggest} Personen. Wir könnten Ihnen zwei Zimmer anbieten.`,
    askDates: "Könnten Sie uns bitte Ihr An- und Abreisedatum nennen?",
    askCheckout: (p) => `Anreise am ${p.from} – wie lange möchten Sie bleiben?`,
    askGuests: "Mit wie vielen Personen kommen Sie?",
    thanks: "Vielen Dank!"
  }
};

export const REPLY_LANGUAGES = Object.keys(T);

export function money(amount, currency = "€") {
  const n = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return currency === "€" ? `€${n}` : `${n} ${currency}`;
}

export function writeReply(parsed, result, { lang, currency = "€" } = {}) {
  const code = T[lang] ? lang : T[parsed.lang] ? parsed.lang : "en";
  const L = T[code];
  const d = iso => formatDate(iso, code);
  const lines = [L.hello + ","];

  if (!parsed.start) lines.push(L.askDates);
  else if (!parsed.end) lines.push(L.askCheckout({ from: d(parsed.start) }));
  if (!parsed.guests) lines.push(L.askGuests);
  if (lines.length > 1) return lines.join("\n");

  if (result.status === "too-many") {
    lines.push(L.tooMany({ biggest: result.biggest }));
  } else if (result.status === "available") {
    lines.push(L.available({ room: result.room.name, from: d(parsed.start), to: d(parsed.end), nights: result.nights, guests: parsed.guests }));
    lines.push(L.price({ perNight: money(result.room.price, currency), total: money(result.total, currency) }));
    lines.push(L.confirm);
  } else if (result.status === "booked") {
    lines.push(L.booked({ from: d(parsed.start), to: d(parsed.end) }));
    if (result.alternatives.length) {
      lines.push(L.alt);
      for (const a of result.alternatives) {
        const total = a.room.price * nightsBetween(a.start, a.end);
        lines.push(L.altLine({ from: d(a.start), to: d(a.end), room: a.room.name, total: money(total, currency) }));
      }
      lines.push(L.altAsk);
    } else {
      lines.push(L.noAlt);
    }
  }
  return lines.join("\n");
}
