import { test } from "node:test";
import assert from "node:assert/strict";
import { overlaps, check, alternatives } from "../docs/js/availability.js";
import { parseICS, toICS } from "../docs/js/ical.js";
import { writeReply } from "../docs/js/reply.js";
import { parseMessage } from "../docs/js/parser.js";

const rooms = [
  { id: "a", name: "Double Room", capacity: 2, price: 45 },
  { id: "b", name: "Family Apartment", capacity: 5, price: 80 }
];
const bookings = [
  { id: "1", roomId: "a", start: "2027-07-10", end: "2027-07-14" },
  { id: "2", roomId: "b", start: "2027-07-01", end: "2027-07-20" }
];

test("check-out day is free for the next guest", () => {
  assert.equal(overlaps("2027-07-14", "2027-07-16", "2027-07-10", "2027-07-14"), false);
  assert.equal(overlaps("2027-07-13", "2027-07-16", "2027-07-10", "2027-07-14"), true);
});

test("offers the cheapest free room that fits", () => {
  const r = check(rooms, bookings, { start: "2027-07-14", end: "2027-07-17", guests: 2 });
  assert.equal(r.status, "available");
  assert.equal(r.room.id, "a");
  assert.equal(r.nights, 3);
  assert.equal(r.total, 135);
});

test("too many guests for any room", () => {
  const r = check(rooms, bookings, { start: "2027-08-01", end: "2027-08-03", guests: 7 });
  assert.equal(r.status, "too-many");
  assert.equal(r.biggest, 5);
});

test("booked dates get the nearest free alternatives of the same length", () => {
  const r = check(rooms, bookings, { start: "2027-07-11", end: "2027-07-13", guests: 2 });
  assert.equal(r.status, "booked");
  assert.ok(r.alternatives.length >= 1);
  for (const a of r.alternatives) {
    assert.equal(overlaps(a.start, a.end, "2027-07-10", "2027-07-14") && a.room.id === "a", false);
  }
  assert.equal(r.alternatives[0].start, "2027-07-08");
});

test("alternatives never start in the past", () => {
  const alts = alternatives(rooms, bookings, { start: "2027-07-11", end: "2027-07-13", guests: 2 }, { today: "2027-07-10" });
  assert.ok(alts.every(a => a.start >= "2027-07-10"));
});

test("iCal round trip keeps the booked nights", () => {
  const ics = toICS(rooms[0], bookings, { now: new Date("2026-12-09T10:00:00Z") });
  assert.match(ics, /DTSTART;VALUE=DATE:20270710/);
  assert.doesNotMatch(ics, /SUMMARY:(?!Reserved)/);
  const back = parseICS(ics);
  assert.deepEqual(back.map(e => [e.start, e.end]), [["2027-07-10", "2027-07-14"]]);
});

test("reads a Booking.com style feed with folded lines", () => {
  const feed = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Booking.com//EN",
    "BEGIN:VEVENT", "DTSTART;VALUE=DATE:20270801", "DTEND;VALUE=DATE:20270805",
    "UID:abc123@booking.com", "SUMMARY:CLOSED - Not avail", " able", "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
  const [e] = parseICS(feed);
  assert.equal(e.start, "2027-08-01");
  assert.equal(e.end, "2027-08-05");
  assert.equal(e.summary, "CLOSED - Not available");
});

test("reply is written in the guest's language with the price", () => {
  const parsed = parseMessage("Përshëndetje, 2 persona nga 14 deri 17 korrik", { today: "2026-12-09" });
  const result = check(rooms, bookings, parsed);
  const text = writeReply(parsed, result);
  assert.match(text, /^Përshëndetje,/);
  assert.match(text, /Double Room/);
  assert.match(text, /€45 për natë, gjithsej €135/);
});

test("reply asks for what is missing", () => {
  const parsed = parseMessage("Hello, how much is a room?", { today: "2026-12-09" });
  const text = writeReply(parsed, check(rooms, bookings, parsed));
  assert.match(text, /arrival and departure dates/);
  assert.match(text, /How many guests/);
});
