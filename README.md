# Rezervo – from message to booking

[![tests](https://github.com/luljanaballa/rezervo/actions/workflows/test.yml/badge.svg)](https://github.com/luljanaballa/rezervo/actions/workflows/test.yml)

**Live app:** https://luljanaballa.github.io/rezervo/

Rezervo helps small guesthouses and holiday rentals answer booking requests that arrive on **WhatsApp**, Instagram, by phone or e-mail. The owner pastes the guest's message; Rezervo reads the dates and the number of guests, checks the calendar and writes the reply **in the guest's language** – with the price, or with the nearest free dates if the room is taken. One tap saves the booking and blocks the nights.

> Albanian version: [README.sq.md](README.sq.md)

<img src="docs/screenshot.png" alt="Rezervo on a phone: a guest's message, the request it found and the reply" width="300">

## The problem

In Albania most small accommodation owners take bookings from four places at once: Booking.com, Airbnb, WhatsApp and the phone. Channel managers keep Booking.com and Airbnb in step, but they ignore WhatsApp – which is where many Albanian guests and returning visitors write first. A booking agreed in a chat never reaches the Booking.com calendar, and in August that means **overbooking**, angry guests and bad reviews. Answering every chat by hand, in several languages, takes hours in high season.

I saw this every summer working at hotel receptions on the Durrës coast, so I built the tool I wanted there.

## What it does

| | |
|---|---|
| **Reads the message** | dates (`12-15 korrik`, `dal 5 al 9 giugno`, `July 20-24`, `vom 12. bis 19. Juli`, `12/07 - 15/07`, `3 nights from 2 August`, `sonte`, `domani`…), guests (`2 të rritur dhe 2 fëmijë`, `family of 4`, `siamo 3`) and the language – Albanian, English, Italian, German |
| **Checks availability** | finds the cheapest free room that fits the group; a guest can arrive on the day another leaves |
| **Writes the reply** | in the guest's language, with price per night and total – or the two closest free dates of the same length; if details are missing, it asks for them |
| **Saves the booking** | one tap blocks the nights; the reply opens straight in WhatsApp |
| **Syncs with Booking.com and Airbnb** | imports their `.ics` calendars and exports Rezervo's own, so nights booked on WhatsApp get blocked there too – and warns when an imported booking clashes with a WhatsApp one |

Everything runs in the browser and is stored only on the device (localStorage): no account, no server, no cost, works offline.

## How it works

```
docs/
  index.html, style.css     mobile-first interface (Albanian / English)
  js/parser.js              rule-based reader for dates, guests and language
  js/availability.js        overlap rules, free rooms, nearest alternatives
  js/reply.js               reply templates in four languages
  js/ical.js                iCalendar (.ics) import and export (RFC 5545)
  js/dates.js               date helpers in UTC
  js/app.js                 user interface and storage
tests/                      22 unit tests (node:test)
.github/workflows/          runs the tests on every push
```

The parser uses plain rules rather than AI: it is instant, free, private and predictable, and the owner can correct any field before the reply is generated.

## Run it

No build step and no dependencies:

```bash
npm test          # 22 passing tests
npm start         # serves docs/ on http://localhost:3000
```

## Limits and next steps

- `.ics` files are uploaded by hand. Automatic sync needs a small server to fetch the calendar links and publish Rezervo's feed at a fixed URL – the next step.
- Booking.com and Airbnb refresh `.ics` calendars every few hours, so a last-minute clash is still possible; Rezervo warns about clashes it can see.
- The parser covers the common ways people write dates in four languages, not every possible phrasing.
- Data lives in one browser; sharing between devices would need an account.

## Tech

JavaScript (ES modules) · HTML · CSS · iCalendar · Node.js test runner · GitHub Actions · GitHub Pages

## Author

Luljana Balla – M.Sc. student in Quantum Information Technology, "Aleksandër Moisiu" University of Durrës · MIT licence
