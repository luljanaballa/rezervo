// iCalendar (.ics) import and export. Booking.com, Airbnb and Vrbo all
// publish each listing's booked nights as an .ics feed, and all of them can
// read one, so .ics is the free, open way to keep calendars in step.

import { makeISO, toISO, addDays } from "./dates.js";

function unfold(text) {
  // Long lines are folded with CRLF + space/tab (RFC 5545 §3.1)
  return String(text).replace(/\r?\n[ \t]/g, "");
}

function parseDateValue(value) {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  if (m[4] !== undefined && m[7]) {
    return toISO(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])));
  }
  return makeISO(+m[1], +m[2], +m[3]);
}

function unescape(v) {
  return v.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();
}

export function parseICS(text) {
  const events = [];
  let current = null;
  for (const raw of unfold(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "BEGIN:VEVENT") current = {};
    else if (line === "END:VEVENT") {
      if (current?.start) {
        if (!current.end || current.end <= current.start) current.end = addDays(current.start, 1);
        events.push(current);
      }
      current = null;
    } else if (current) {
      const i = line.indexOf(":");
      if (i < 0) continue;
      const name = line.slice(0, i).split(";")[0].toUpperCase();
      const value = line.slice(i + 1);
      if (name === "DTSTART") current.start = parseDateValue(value);
      else if (name === "DTEND") current.end = parseDateValue(value);
      else if (name === "SUMMARY") current.summary = unescape(value);
      else if (name === "UID") current.uid = value.trim();
    }
  }
  return events;
}

function icsDate(iso) {
  return iso.replace(/-/g, "");
}

function escape(v) {
  return String(v).replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
}

function fold(line) {
  const out = [];
  while (line.length > 74) {
    out.push(line.slice(0, 74));
    line = " " + line.slice(74);
  }
  out.push(line);
  return out.join("\r\n");
}

// Exports one room's bookings. Guest names are left out on purpose: the feed
// is read by other platforms and should only say which nights are taken.
export function toICS(room, bookings, { now = new Date(), product = "Rezervo" } = {}) {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${product}//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escape(room.name)}`
  ];
  for (const b of bookings.filter(b => b.roomId === room.id).sort((a, c) => a.start.localeCompare(c.start))) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${escape(b.id)}@rezervo`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(b.start)}`,
      `DTEND;VALUE=DATE:${icsDate(b.end)}`,
      "SUMMARY:Reserved",
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
