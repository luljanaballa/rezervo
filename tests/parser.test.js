import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMessage, detectLanguage } from "../docs/js/parser.js";

const today = "2026-12-09";
const p = text => parseMessage(text, { today });

test("Albanian: range with 'nga … deri më' and persons", () => {
  const r = p("Përshëndetje, a keni dhomë të lirë për 2 persona nga 12 deri më 15 korrik?");
  assert.equal(r.lang, "sq");
  assert.equal(r.start, "2027-07-12");
  assert.equal(r.end, "2027-07-15");
  assert.equal(r.nights, 3);
  assert.equal(r.guests, 2);
  assert.deepEqual(r.missing, []);
});

test("Albanian: adults and children are added up", () => {
  const r = p("Tung, jemi 2 të rritur dhe 2 fëmijë, 3-10 gusht. Sa kushton?");
  assert.equal(r.guests, 4);
  assert.equal(r.children, 2);
  assert.equal(r.start, "2027-08-03");
  assert.equal(r.end, "2027-08-10");
});

test("English: month first, nights count and a start date", () => {
  assert.deepEqual(
    [p("Hi! Do you have a room July 20-24 for 3 people?").start, p("Hi! Do you have a room July 20-24 for 3 people?").end],
    ["2027-07-20", "2027-07-24"]
  );
  const r = p("Hello, we would like 4 nights from 2nd August, 2 adults. Thanks!");
  assert.equal(r.lang, "en");
  assert.equal(r.start, "2027-08-02");
  assert.equal(r.end, "2027-08-06");
  assert.equal(r.guests, 2);
});

test("English: range across two months and a couple", () => {
  const r = p("Hello, me and my wife, 28 July to 3 August?");
  assert.equal(r.start, "2027-07-28");
  assert.equal(r.end, "2027-08-03");
  assert.equal(r.guests, 2);
});

test("Italian: dal … al … and persone", () => {
  const r = p("Buongiorno, vorrei una camera dal 5 al 9 giugno per 3 persone. Grazie");
  assert.equal(r.lang, "it");
  assert.equal(r.start, "2027-06-05");
  assert.equal(r.end, "2027-06-09");
  assert.equal(r.guests, 3);
});

test("German: vom … bis … and Personen", () => {
  const r = p("Hallo, haben Sie vom 12. bis 19. Juli ein Zimmer für 2 Personen frei?");
  assert.equal(r.lang, "de");
  assert.equal(r.start, "2027-07-12");
  assert.equal(r.end, "2027-07-19");
  assert.equal(r.guests, 2);
});

test("numeric dates and a week", () => {
  const a = p("4 persona 12/07 - 15/07");
  assert.equal(a.start, "2027-07-12");
  assert.equal(a.end, "2027-07-15");
  const b = p("One week from 1 September for 2 adults");
  assert.equal(b.start, "2027-09-01");
  assert.equal(b.end, "2027-09-08");
});

test("a date in the past rolls to next year; a stay over New Year works", () => {
  const r = p("28 dhjetor deri 3 janar, 2 veta");
  assert.equal(r.start, "2026-12-28");
  assert.equal(r.end, "2027-01-03");
  const s = p("1-4 qershor 2027 per 2 persona");
  assert.equal(s.start, "2027-06-01");
});

test("reports what is missing", () => {
  assert.deepEqual(p("Përshëndetje, sa kushton një dhomë?").missing, ["dates", "guests"]);
  assert.deepEqual(p("Hello, 3 people arriving 14 July").missing, ["checkout"]);
  assert.deepEqual(p("dal 1 al 4 agosto").missing, ["guests"]);
});

test("words that look like months are not dates", () => {
  // "janë" (are) must not be read as "jan"
  const r = p("Ne janë 2 persona");
  assert.equal(r.start, null);
});

test("language detection", () => {
  assert.equal(detectLanguage("Faleminderit shumë"), "sq");
  assert.equal(detectLanguage("Grazie mille, a presto"), "it");
  assert.equal(detectLanguage("Danke, bis bald"), "de");
  assert.equal(detectLanguage("Thanks a lot"), "en");
});

test("group size phrases and couples", () => {
  assert.equal(p("Hi, for 2 nights from 5 july, we are 3").guests, 3);
  assert.equal(p("Hello, August 10 to August 14 for a family of 4?").guests, 4);
  assert.equal(p("Përshëndetje, unë dhe gruaja për 3 netë nga 20 gusht").guests, 2);
  const r = p("we are 6 friends, 1st to 5th of July");
  assert.equal(r.guests, 6);
  assert.equal(r.start, "2027-07-01");
  assert.equal(r.end, "2027-07-05");
});

test("tonight and tomorrow", () => {
  const a = p("Përshëndetje, a ka dhomë për sonte? Jemi 2");
  assert.equal(a.start, today);
  assert.equal(a.nights, 1);
  const b = p("domani 2 notti, siamo 2");
  assert.equal(b.start, "2026-12-10");
  assert.equal(b.end, "2026-12-12");
});
