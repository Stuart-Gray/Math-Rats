/* Things she keeps between runs: the daily play streak and the sticker book.
   Saved under their own key (vl-house-of-x-book) so "Reset progress" in the grown-ups' report,
   which clears levels and stats, doesn't take her stickers away. Never rename the key. */
import { loadJSON, saveJSON } from './storage.js';

export const BOOK_KEY = 'vl-house-of-x-book';
export const book = Object.assign({ days: [], streak: 0, best: 0, stickers: {} }, loadJSON(BOOK_KEY) || {});
book.stickers = book.stickers || {}; book.days = Array.isArray(book.days) ? book.days : [];
export const saveBook = () => saveJSON(BOOK_KEY, book);

/* Local calendar day, so the streak follows her clock, not UTC. */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayBefore = k => { const [y, m, d] = k.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 1)); };

/* The streak as it stands today: still alive if she played today or yesterday. */
export function streakNow() {
  const last = book.days[book.days.length - 1], today = dayKey();
  if (!last) return { streak: 0, today: false, alive: false };
  if (last === today) return { streak: book.streak, today: true, alive: true };
  if (last === dayBefore(today)) return { streak: book.streak, today: false, alive: true };
  return { streak: 0, today: false, alive: false };
}

/* Call when she does something real (solves a puzzle, finishes a Cheese Dash).
   Returns the new streak the first time each day, otherwise null. */
export function markPlayed() {
  const today = dayKey(), last = book.days[book.days.length - 1];
  if (last === today) return null;
  book.streak = last === dayBefore(today) ? book.streak + 1 : 1;
  book.best = Math.max(book.best, book.streak);
  book.days.push(today); book.days = book.days.slice(-120);
  saveBook();
  return book.streak;
}

/* The last 7 days, oldest first, for the paw-print strip on the title screen. */
export function lastWeek() {
  const set = new Set(book.days), out = [];
  let k = dayKey();
  for (let i = 0; i < 7; i++) { out.unshift({ k, on: set.has(k), today: i === 0 }); k = dayBefore(k); }
  return out;
}

export const hasSticker = id => !!book.stickers[id];
/* Returns true when the sticker is new. */
export function addSticker(id) {
  if (book.stickers[id]) return false;
  book.stickers[id] = Date.now(); saveBook(); return true;
}
