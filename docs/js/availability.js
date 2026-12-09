// Availability rules. A booking occupies the nights from `start` up to, but
// not including, `end` (the check-out day), so a guest can check in on the
// day another checks out.

import { addDays, nightsBetween } from "./dates.js";

export function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

export function isRoomFree(roomId, start, end, bookings, ignoreId = null) {
  return !bookings.some(b => b.roomId === roomId && b.id !== ignoreId && overlaps(start, end, b.start, b.end));
}

export function freeRooms(rooms, bookings, { start, end, guests = 1 }) {
  return rooms
    .filter(r => r.capacity >= guests)
    .filter(r => isRoomFree(r.id, start, end, bookings))
    .sort((a, b) => a.price - b.price || a.capacity - b.capacity);
}

// Finds the closest stays of the same length that are free, looking up to
// `window` days before and after the requested dates.
export function alternatives(rooms, bookings, { start, end, guests = 1 }, { window = 14, limit = 2, today = null } = {}) {
  const nights = nightsBetween(start, end);
  const out = [];
  for (let shift = 1; shift <= window && out.length < limit; shift++) {
    for (const dir of [1, -1]) {
      const s = addDays(start, dir * shift);
      if (today && s < today) continue;
      const e = addDays(s, nights);
      const room = freeRooms(rooms, bookings, { start: s, end: e, guests })[0];
      if (room && out.length < limit && !out.some(o => o.start === s)) out.push({ start: s, end: e, room });
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

export function check(rooms, bookings, request, options = {}) {
  const { start, end, guests = 1 } = request;
  if (!start || !end) return { status: "incomplete" };
  const biggest = Math.max(0, ...rooms.map(r => r.capacity));
  if (guests > biggest) return { status: "too-many", biggest };
  const free = freeRooms(rooms, bookings, { start, end, guests });
  if (free.length) {
    const room = free[0];
    const nights = nightsBetween(start, end);
    return { status: "available", room, nights, total: room.price * nights, others: free.slice(1) };
  }
  return { status: "booked", alternatives: alternatives(rooms, bookings, request, options) };
}
