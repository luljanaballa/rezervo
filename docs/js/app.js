// Rezervo – user interface. All data stays in this browser (localStorage).

import { parseMessage } from "./parser.js";
import { check, isRoomFree, freeRooms, overlaps } from "./availability.js";
import { writeReply, money } from "./reply.js";
import { parseICS, toICS } from "./ical.js";
import { todayISO, addDays, nightsBetween, formatDate, makeISO, monthName } from "./dates.js";

// ---------- translations ----------
const UI = {
  sq: {
    tagline: "nga mesazhi në rezervim",
    "tab.inbox": "Mesazhe", "tab.calendar": "Kalendari", "tab.bookings": "Rezervimet", "tab.rooms": "Dhomat",
    "inbox.label": "Ngjit mesazhin e klientit",
    "inbox.placeholder": "p.sh. Përshëndetje, a keni dhomë për 2 persona nga 12 deri më 15 korrik?",
    "inbox.examples": "Shembuj:", "inbox.read": "Lexo mesazhin",
    "result.title": "Kërkesa", "result.reply": "Përgjigja për klientin", "result.copy": "Kopjo", "result.whatsapp": "Hap në WhatsApp",
    "field.checkin": "Mbërritja", "field.checkout": "Largimi", "field.guests": "Persona", "field.lang": "Gjuha",
    "save.title": "Ruaje rezervimin", "save.room": "Dhoma", "save.guest": "Emri i klientit", "save.phone": "Telefoni",
    "save.source": "Burimi", "save.button": "Ruaj dhe blloko datat", "source.phone": "Telefon",
    "legend.other": "Tjetër", "bookings.title": "Rezervimet e ardhshme",
    "rooms.title": "Dhomat dhe çmimet", "rooms.add": "+ Shto dhomë",
    "sync.title": "Sinkronizimi me Booking.com dhe Airbnb",
    "sync.help": "Shkarko skedarin e kalendarit (.ics) nga Booking.com ose Airbnb dhe ngarkoje këtu, që datat e zëna atje të shfaqen në Rezervo. Pastaj shkarko .ics e Rezervo-s dhe importoje atje, që të bllokohen datat e rezervuara në WhatsApp.",
    "sync.source": "Nga", "sync.import": "Ngarko .ics", "sync.export": "Shkarko .ics e Rezervo-s",
    "settings.title": "Cilësimet", "settings.currency": "Monedha", "settings.demo": "Rikthe të dhënat demo", "settings.clear": "Fshi të gjitha",
    "settings.privacy": "Të dhënat ruhen vetëm në këtë shfletues. Asgjë nuk dërgohet në internet.",
    footer: "Projekt nga Luljana Balla ·",
    status: { available: "E lirë", booked: "E zënë", "too-many": "Shumë persona", incomplete: "Mungojnë të dhëna" },
    missing: { dates: "datat", checkout: "data e largimit", guests: "numri i personave" },
    summaryMissing: m => `Mesazhi nuk tregon ${m}. Përgjigja e pyet klientin.`,
    summaryAvailable: (r, n, g, total) => `${r} është e lirë për ${n} ${n === 1 ? "natë" : "netë"}, ${g} ${g === 1 ? "person" : "persona"}. Totali: <b>${total}</b>.`,
    summaryBooked: k => k ? `Të zëna. Gjeta ${k} data alternative afër.` : "Të zëna, dhe nuk ka vend as në ditët përreth.",
    summaryTooMany: b => `Dhoma më e madhe merr ${b} persona.`,
    copied: "U kopjua", saved: "Rezervimi u ruajt dhe datat u bllokuan",
    notFree: "Kjo dhomë nuk është më e lirë për këto data", noBookings: "Nuk ka rezervime të ardhshme.",
    del: "Fshi", confirmDelete: "Ta fshij këtë rezervim?", confirmClear: "Të fshihen të gjitha dhomat dhe rezervimet?",
    confirmRoomDelete: n => `Kjo dhomë ka ${n} rezervime. T'i fshij të gjitha?`,
    room: "Emri", capacity: "Persona", price: "Çmimi/natë", newRoom: "Dhomë e re",
    imported: (n, conflicts) => `U importuan ${n} periudha të zëna.` + (conflicts ? ` Kujdes: ${conflicts} prej tyre përputhen me rezervime nga WhatsApp – mbirezervim!` : ""),
    importFailed: "Ky skedar nuk duket si kalendar .ics.",
    nights: n => `${n} ${n === 1 ? "natë" : "netë"}`,
    guestsShort: g => `${g} pers.`,
    calFree: "Kliko një ditë të zënë për detaje.",
    demoRestored: "U rikthyen të dhënat demo", cleared: "Të dhënat u fshinë",
    direct: "direkt"
  },
  en: {
    tagline: "from message to booking",
    "tab.inbox": "Messages", "tab.calendar": "Calendar", "tab.bookings": "Bookings", "tab.rooms": "Rooms",
    "inbox.label": "Paste the guest's message",
    "inbox.placeholder": "e.g. Hi, do you have a room for 2 people from 12 to 15 July?",
    "inbox.examples": "Examples:", "inbox.read": "Read message",
    "result.title": "Request", "result.reply": "Reply to the guest", "result.copy": "Copy", "result.whatsapp": "Open in WhatsApp",
    "field.checkin": "Check-in", "field.checkout": "Check-out", "field.guests": "Guests", "field.lang": "Language",
    "save.title": "Save the booking", "save.room": "Room", "save.guest": "Guest name", "save.phone": "Phone",
    "save.source": "Source", "save.button": "Save and block the dates", "source.phone": "Phone",
    "legend.other": "Other", "bookings.title": "Upcoming bookings",
    "rooms.title": "Rooms and prices", "rooms.add": "+ Add room",
    "sync.title": "Sync with Booking.com and Airbnb",
    "sync.help": "Download the calendar file (.ics) from Booking.com or Airbnb and upload it here, so the nights booked there show up in Rezervo. Then download Rezervo's .ics and import it there, so nights booked on WhatsApp get blocked.",
    "sync.source": "From", "sync.import": "Upload .ics", "sync.export": "Download Rezervo .ics",
    "settings.title": "Settings", "settings.currency": "Currency", "settings.demo": "Restore demo data", "settings.clear": "Delete everything",
    "settings.privacy": "Your data is stored only in this browser. Nothing is sent over the internet.",
    footer: "A project by Luljana Balla ·",
    status: { available: "Available", booked: "Booked", "too-many": "Too many guests", incomplete: "Missing details" },
    missing: { dates: "the dates", checkout: "the check-out date", guests: "the number of guests" },
    summaryMissing: m => `The message doesn't say ${m}. The reply asks the guest.`,
    summaryAvailable: (r, n, g, total) => `${r} is free for ${n} ${n === 1 ? "night" : "nights"}, ${g} ${g === 1 ? "guest" : "guests"}. Total: <b>${total}</b>.`,
    summaryBooked: k => k ? `Booked. I found ${k} nearby alternative dates.` : "Booked, and nothing free on the nearby days either.",
    summaryTooMany: b => `The largest room sleeps ${b}.`,
    copied: "Copied", saved: "Booking saved and dates blocked",
    notFree: "That room is no longer free for these dates", noBookings: "No upcoming bookings.",
    del: "Delete", confirmDelete: "Delete this booking?", confirmClear: "Delete all rooms and bookings?",
    confirmRoomDelete: n => `This room has ${n} bookings. Delete them all?`,
    room: "Name", capacity: "Guests", price: "Price/night", newRoom: "New room",
    imported: (n, conflicts) => `Imported ${n} booked periods.` + (conflicts ? ` Warning: ${conflicts} of them clash with WhatsApp bookings – overbooking!` : ""),
    importFailed: "This file doesn't look like an .ics calendar.",
    nights: n => `${n} ${n === 1 ? "night" : "nights"}`,
    guestsShort: g => `${g} guests`,
    calFree: "Tap a booked day for details.",
    demoRestored: "Demo data restored", cleared: "Data deleted",
    direct: "direct"
  }
};

// ---------- state ----------
const KEY = "rezervo:v1";
const today = todayISO();
const $ = id => document.getElementById(id);
const uid = () => Math.random().toString(36).slice(2, 10);
let uiLang = "sq";
let state = load();
uiLang = state.settings.uiLang || "sq";
let monthCursor = firstOfMonth(seasonStart());
let current = null; // the request being looked at

function seasonYear() {
  const y = Number(today.slice(0, 4));
  return today > `${y}-06-01` ? y + 1 : y;
}
function seasonStart() { return `${seasonYear()}-07-01`; }
function firstOfMonth(iso) { return iso.slice(0, 8) + "01"; }

function demoData() {
  const y = seasonYear();
  const d = (m, day) => makeISO(y, m, day);
  const rooms = [
    { id: "r1", name: "Double Room", capacity: 2, price: 45 },
    { id: "r2", name: "Sea View Room", capacity: 3, price: 60 },
    { id: "r3", name: "Family Apartment", capacity: 5, price: 85 }
  ];
  const bookings = [
    { roomId: "r1", start: d(7, 10), end: d(7, 14), guest: "Ardit Hoxha", source: "whatsapp" },
    { roomId: "r1", start: d(7, 18), end: d(7, 25), guest: "Booking.com", source: "booking" },
    { roomId: "r1", start: d(8, 1), end: d(8, 9), guest: "Marco Rossi", source: "whatsapp" },
    { roomId: "r2", start: d(7, 5), end: d(7, 12), guest: "Airbnb", source: "airbnb" },
    { roomId: "r2", start: d(7, 12), end: d(7, 16), guest: "Elira Kola", source: "instagram" },
    { roomId: "r2", start: d(8, 2), end: d(8, 16), guest: "Booking.com", source: "booking" },
    { roomId: "r3", start: d(7, 1), end: d(7, 20), guest: "Booking.com", source: "booking" },
    { roomId: "r3", start: d(7, 24), end: d(8, 7), guest: "Familja Shehu", source: "phone" }
  ].map(b => ({ id: uid(), ...b }));
  return { rooms, bookings, settings: { currency: "€", uiLang } };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (Array.isArray(s.rooms) && Array.isArray(s.bookings)) return { settings: {}, ...s };
    }
  } catch { /* storage blocked or corrupt: start with demo data */ }
  return demoData();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep in memory */ }
}

// ---------- helpers ----------
const t = key => UI[uiLang][key] ?? UI.sq[key] ?? key;
const L = () => UI[uiLang];
const cur = () => state.settings.currency || "€";
const roomById = id => state.rooms.find(r => r.id === id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isImported = s => s === "booking" || s === "airbnb" || s === "other";

let toastTimer;
function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 3200);
}

function applyI18n() {
  document.documentElement.lang = uiLang;
  document.querySelectorAll("[data-i18n]").forEach(el => (el.textContent = t(el.dataset.i18n)));
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => (el.placeholder = t(el.dataset.i18nPlaceholder)));
  $("lang-toggle").textContent = uiLang === "sq" ? "EN" : "SQ";
}

// ---------- tabs ----------
function showTab(name) {
  document.querySelectorAll(".tabs button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
  document.querySelectorAll(".tab-panel").forEach(p => (p.hidden = p.id !== "tab-" + name));
  if (name === "calendar") renderCalendar();
  if (name === "bookings") renderBookings();
  if (name === "rooms") renderRooms();
}

// ---------- inbox ----------
const EXAMPLES = [
  ["🇦🇱", "Përshëndetje! A keni dhomë të lirë për 2 persona nga 14 deri më 17 korrik? Sa kushton?"],
  ["🇦🇱", "Tung, jemi 2 të rritur dhe 2 fëmijë, 10-15 korrik. A keni apartament?"],
  ["🇬🇧", "Hi! Do you have a room for 2 people, 3 nights from 21 July?"],
  ["🇮🇹", "Buongiorno, vorrei una camera dal 3 al 10 agosto per 3 persone. Grazie!"],
  ["🇩🇪", "Hallo, haben Sie vom 12. bis 16. August ein Zimmer für 2 Personen frei?"],
  ["❓", "Hello, how much is a room per night?"]
];

function renderExamples() {
  $("examples").innerHTML = EXAMPLES.map((e, i) =>
    `<button type="button" class="chip" data-i="${i}">${e[0]} ${esc(e[1].slice(0, 28))}…</button>`).join("");
}

function readMessage() {
  const text = $("message").value.trim();
  if (!text) { $("message").focus(); return; }
  const parsed = parseMessage(text, { today });
  current = { ...parsed };
  $("f-start").value = parsed.start || "";
  $("f-end").value = parsed.end || "";
  $("f-guests").value = parsed.guests || "";
  $("f-lang").value = parsed.lang;
  $("result").hidden = false;
  recompute();
  $("result").scrollIntoView({ behavior: "smooth", block: "start" });
}

function requestFromFields() {
  const start = $("f-start").value || null;
  let end = $("f-end").value || null;
  if (start && end && end <= start) end = null;
  const guests = Number($("f-guests").value) || null;
  const missing = [];
  if (!start) missing.push("dates");
  else if (!end) missing.push("checkout");
  if (!guests) missing.push("guests");
  return { start, end, guests, lang: $("f-lang").value, nights: start && end ? nightsBetween(start, end) : null, missing };
}

function recompute() {
  const req = requestFromFields();
  current = req;
  const result = req.missing.length ? { status: "incomplete" } : check(state.rooms, state.bookings, req, { today });
  current.result = result;

  const badge = $("status");
  badge.textContent = L().status[result.status];
  badge.className = "badge " + ({ available: "ok", booked: "bad", "too-many": "warn", incomplete: "warn" }[result.status]);

  let summary = "";
  if (result.status === "incomplete") summary = L().summaryMissing(req.missing.map(m => L().missing[m]).join(", "));
  else if (result.status === "available") summary = L().summaryAvailable(esc(result.room.name), result.nights, req.guests, money(result.total, cur()));
  else if (result.status === "booked") summary = L().summaryBooked(result.alternatives.length);
  else if (result.status === "too-many") summary = L().summaryTooMany(result.biggest);
  $("summary").innerHTML = summary;

  const reply = writeReply(req, result, { lang: req.lang, currency: cur() });
  $("reply").value = reply;
  updateWhatsApp();

  // save form: only when the dates and guests are known
  const form = $("save-form");
  if (req.start && req.end && req.guests) {
    const options = freeRooms(state.rooms, state.bookings, req);
    form.hidden = options.length === 0;
    $("s-room").innerHTML = options.map(r =>
      `<option value="${r.id}">${esc(r.name)} · ${money(r.price * req.nights, cur())}</option>`).join("");
  } else {
    form.hidden = true;
  }
}

function updateWhatsApp() {
  $("whatsapp").href = "https://wa.me/?text=" + encodeURIComponent($("reply").value);
}

async function copyReply() {
  try {
    await navigator.clipboard.writeText($("reply").value);
  } catch {
    $("reply").select();
    document.execCommand("copy");
  }
  toast(t("copied"));
}

function saveBooking(e) {
  e.preventDefault();
  const req = current;
  const roomId = $("s-room").value;
  if (!req?.start || !req?.end || !roomId) return;
  if (!isRoomFree(roomId, req.start, req.end, state.bookings)) { toast(t("notFree")); recompute(); return; }
  state.bookings.push({
    id: uid(), roomId, start: req.start, end: req.end, guests: req.guests,
    guest: $("s-name").value.trim(), phone: $("s-phone").value.trim(), source: $("s-source").value
  });
  save();
  $("s-name").value = "";
  $("s-phone").value = "";
  toast(t("saved"));
  monthCursor = firstOfMonth(req.start);
  recompute();
}

// ---------- calendar ----------
function renderCalendar() {
  const [y, m] = monthCursor.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const title = `${monthName(m, uiLang)} ${y}`;
  $("month-title").textContent = title;

  const dates = Array.from({ length: days }, (_, i) => makeISO(y, m, i + 1));
  const head = "<thead><tr><th></th>" + dates.map(d => {
    const dow = new Date(d + "T00:00:00Z").getUTCDay();
    const cls = [d === today ? "today" : "", dow === 0 || dow === 6 ? "weekend" : ""].join(" ").trim();
    return `<th class="${cls}">${Number(d.slice(8))}</th>`;
  }).join("") + "</tr></thead>";

  const body = "<tbody>" + state.rooms.map(room => {
    const cells = dates.map(d => {
      const b = state.bookings.find(x => x.roomId === room.id && x.start <= d && d < x.end);
      if (!b) return "<td></td>";
      const first = b.start === d ? " first" : "";
      return `<td class="busy ${esc(b.source || "other")}${first}" data-id="${b.id}" title="${esc(b.guest || "")}"></td>`;
    }).join("");
    return `<tr><th title="${esc(room.name)}">${esc(room.name)}</th>${cells}</tr>`;
  }).join("") + "</tbody>";

  $("calendar").innerHTML = head + body;
  $("cal-detail").textContent = t("calFree");
}

function bookingLine(b) {
  const room = roomById(b.roomId);
  const lang = uiLang;
  const who = b.guest || (isImported(b.source) ? (b.source === "booking" ? "Booking.com" : b.source === "airbnb" ? "Airbnb" : "–") : "–");
  return `${who} · ${room ? room.name : "?"} · ${formatDate(b.start, lang)} – ${formatDate(b.end, lang)} (${L().nights(nightsBetween(b.start, b.end))})`;
}

// ---------- bookings list ----------
function renderBookings() {
  const upcoming = state.bookings.filter(b => b.end >= today).sort((a, b) => a.start.localeCompare(b.start));
  if (!upcoming.length) { $("booking-list").innerHTML = `<li class="muted">${esc(t("noBookings"))}</li>`; return; }
  $("booking-list").innerHTML = upcoming.map(b => {
    const room = roomById(b.roomId);
    const nights = nightsBetween(b.start, b.end);
    const label = { whatsapp: "WhatsApp", instagram: "Instagram", phone: t("source.phone"), email: "E-mail", booking: "Booking", airbnb: "Airbnb", other: t("legend.other") }[b.source] || b.source;
    const meta = [
      `${formatDate(b.start, uiLang)} – ${formatDate(b.end, uiLang)}`, L().nights(nights),
      b.guests ? L().guestsShort(b.guests) : "", room && !isImported(b.source) ? money(room.price * nights, cur()) : "", b.phone || ""
    ].filter(Boolean).join(" · ");
    return `<li><span class="tag ${esc(b.source)}">${esc(label)}</span>
      <div class="grow"><div class="title">${esc(b.guest || "–")} · ${esc(room ? room.name : "?")}</div><div class="meta">${esc(meta)}</div></div>
      <button class="ghost small" type="button" data-delete="${b.id}">${esc(t("del"))}</button></li>`;
  }).join("");
}

// ---------- rooms ----------
function renderRooms() {
  $("room-list").innerHTML = state.rooms.map(r => `
    <div class="room-row" data-room="${r.id}">
      <label><span>${esc(t("room"))}</span><input data-field="name" value="${esc(r.name)}"></label>
      <label><span>${esc(t("capacity"))}</span><input data-field="capacity" type="number" min="1" max="30" value="${r.capacity}"></label>
      <label><span>${esc(t("price"))}</span><input data-field="price" type="number" min="0" step="1" value="${r.price}"></label>
      <button class="danger" type="button" data-remove="${r.id}" aria-label="${esc(t("del"))}">✕</button>
    </div>`).join("");
  const opts = state.rooms.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join("");
  $("ics-room").innerHTML = opts;
  $("currency").value = cur();
}

function onRoomInput(e) {
  const row = e.target.closest("[data-room]");
  if (!row) return;
  const room = roomById(row.dataset.room);
  const field = e.target.dataset.field;
  if (field === "name") room.name = e.target.value.trim() || t("newRoom");
  if (field === "capacity") room.capacity = Math.max(1, Number(e.target.value) || 1);
  if (field === "price") room.price = Math.max(0, Number(e.target.value) || 0);
  save();
}

function removeRoom(id) {
  const n = state.bookings.filter(b => b.roomId === id).length;
  if (n && !confirm(L().confirmRoomDelete(n))) return;
  state.rooms = state.rooms.filter(r => r.id !== id);
  state.bookings = state.bookings.filter(b => b.roomId !== id);
  save();
  renderRooms();
}

// ---------- iCal ----------
async function importICS(file) {
  const roomId = $("ics-room").value;
  const source = $("ics-source").value;
  const text = await file.text();
  const events = parseICS(text);
  if (!/BEGIN:VCALENDAR/i.test(text)) { $("ics-status").textContent = t("importFailed"); return; }
  // a new import from the same channel replaces the previous one
  state.bookings = state.bookings.filter(b => !(b.roomId === roomId && b.source === source));
  let conflicts = 0;
  for (const ev of events) {
    if (ev.end < today) continue;
    if (state.bookings.some(b => b.roomId === roomId && !isImported(b.source) && overlaps(ev.start, ev.end, b.start, b.end))) conflicts++;
    state.bookings.push({ id: uid(), roomId, start: ev.start, end: ev.end, guest: ev.summary || "", source, uid: ev.uid });
  }
  save();
  $("ics-status").textContent = L().imported(events.length, conflicts);
  $("ics-file").value = "";
}

function exportICS() {
  const room = roomById($("ics-room").value);
  if (!room) return;
  // only the bookings Rezervo knows about first-hand: re-exporting Booking's
  // own nights back to Booking would only create loops
  const own = state.bookings.filter(b => !isImported(b.source));
  const blob = new Blob([toICS(room, own)], { type: "text/calendar" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "rezervo-" + room.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- events ----------
function wire() {
  document.querySelector(".tabs").addEventListener("click", e => {
    const b = e.target.closest("button[data-tab]");
    if (b) showTab(b.dataset.tab);
  });
  $("lang-toggle").addEventListener("click", () => {
    uiLang = uiLang === "sq" ? "en" : "sq";
    state.settings.uiLang = uiLang;
    save();
    applyI18n();
    if (!$("result").hidden) recompute();
    const open = document.querySelector('.tabs [aria-selected="true"]').dataset.tab;
    showTab(open);
  });
  $("examples").addEventListener("click", e => {
    const c = e.target.closest(".chip");
    if (!c) return;
    $("message").value = EXAMPLES[c.dataset.i][1];
    readMessage();
  });
  $("read").addEventListener("click", readMessage);
  $("message").addEventListener("keydown", e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) readMessage(); });
  ["f-start", "f-end", "f-guests", "f-lang"].forEach(id => $(id).addEventListener("change", recompute));
  $("reply").addEventListener("input", updateWhatsApp);
  $("copy").addEventListener("click", copyReply);
  $("save-form").addEventListener("submit", saveBooking);

  $("prev-month").addEventListener("click", () => { monthCursor = firstOfMonth(addDays(monthCursor, -1)); renderCalendar(); });
  $("next-month").addEventListener("click", () => { monthCursor = firstOfMonth(addDays(monthCursor, 32)); renderCalendar(); });
  $("calendar").addEventListener("click", e => {
    const td = e.target.closest("td.busy");
    if (!td) return;
    const b = state.bookings.find(x => x.id === td.dataset.id);
    if (b) $("cal-detail").textContent = bookingLine(b);
  });

  $("booking-list").addEventListener("click", e => {
    const id = e.target.closest("[data-delete]")?.dataset.delete;
    if (!id || !confirm(t("confirmDelete"))) return;
    state.bookings = state.bookings.filter(b => b.id !== id);
    save();
    renderBookings();
  });

  $("room-list").addEventListener("change", onRoomInput);
  $("room-list").addEventListener("click", e => {
    const id = e.target.closest("[data-remove]")?.dataset.remove;
    if (id) removeRoom(id);
  });
  $("add-room").addEventListener("click", () => {
    state.rooms.push({ id: uid(), name: t("newRoom"), capacity: 2, price: 40 });
    save();
    renderRooms();
  });
  $("ics-file").addEventListener("change", e => { const f = e.target.files[0]; if (f) importICS(f); });
  $("ics-export").addEventListener("click", exportICS);
  $("currency").addEventListener("change", e => { state.settings.currency = e.target.value; save(); });
  $("reset-demo").addEventListener("click", () => { state = demoData(); save(); renderRooms(); toast(t("demoRestored")); });
  $("clear-all").addEventListener("click", () => {
    if (!confirm(t("confirmClear"))) return;
    state = { rooms: [], bookings: [], settings: { currency: cur(), uiLang } };
    save();
    renderRooms();
    toast(t("cleared"));
  });
}

applyI18n();
renderExamples();
wire();
save();
