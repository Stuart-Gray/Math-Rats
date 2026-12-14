/* Cheese Dash: quick mental-math facts for the speed round between rooms. Pure, no DOM.
   Every answer is a whole number. Levels follow the puzzle levels: Easy and Medium never use
   negatives; Hard and Expert do only when negatives are allowed. Missing-number facts
   (□ + 7 = 15) are tiny one-step equations, so the Dash practises the same "undo it" thinking. */
import { F, P } from './format.js';

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const BOX = '<span class="dbox">?</span>';

/* Tips shown after a miss: mental-math tricks, not just the answer. */
function addTip(a, b) {
  if (b >= 7 && b <= 9 && a >= 0) return `Add 10, then take back ${10 - b}: ${a} + 10 = ${a + 10}, then ${a + 10} − ${10 - b} = ${a + b}.`;
  if (a < 0 || b < 0) return 'On a number line, adding moves right and subtracting moves left, even past zero.';
  if (b >= 10) return `Add the tens first, then the ones: ${a} + ${b - b % 10} = ${a + b - b % 10}, then + ${b % 10}.`;
  return `Count on from the bigger number: start at ${Math.max(a, b)} and count up ${Math.min(a, b)}.`;
}
function subTip(a, b) {
  if (a - b < 0) return `Go down to zero first, then keep going below: ${a} − ${a} = 0, then ${b - a} more is ${F(a - b)}.`;
  if (b >= 7 && b <= 9) return `Take away 10, then add back ${10 - b}: ${a} − 10 = ${a - 10}, then + ${10 - b} = ${a - b}.`;
  return `Count up from ${b} to ${a}. The jump is the answer.`;
}
const mulTip = (a, b) => {
  const [x, y] = [Math.abs(a), Math.abs(b)];
  const sign = (a < 0) !== (b < 0) ? ' Different signs make a negative.' : (a < 0 && b < 0 ? ' Two negatives make a positive.' : '');
  if (y === 9 || x === 9) { const o = x === 9 ? y : x; return `Times 9 is times 10, take one away: ${o} × 10 = ${o * 10}, minus ${o} = ${o * 9}.${sign}`; }
  if (y === 5 || x === 5) { const o = x === 5 ? y : x; return `Times 5 is half of times 10: ${o} × 10 = ${o * 10}, half is ${o * 5}.${sign}`; }
  if (y === 4 || x === 4) { const o = x === 4 ? y : x; return `Times 4 is double, then double again: ${o} → ${o * 2} → ${o * 4}.${sign}`; }
  return `Skip-count by ${Math.min(x, y)}: ${Array.from({ length: Math.min(Math.max(x, y), 6) }, (_, i) => Math.min(x, y) * (i + 1)).join(', ')}${Math.max(x, y) > 6 ? ', …' : '.'}${sign}`;
};
const divTip = (n, d, q) => `Think times table: ${F(d)} × what = ${F(n)}? ${F(d)} × ${P(q)} = ${F(n)}.`;

function add(L, neg) {
  if (neg && Math.random() < 0.5) {
    const a = ri(-12, 12) || -3, b = ri(-12, 12) || 5;
    return { q: `${F(a)} + ${P(b)}`, ans: a + b, kind: 'neg', tip: addTip(a, b) };
  }
  const [a, b] = L === 1 ? [ri(2, 10), ri(2, 10)] : L === 2 ? [ri(11, 40), ri(4, 9)] : [ri(15, 70), pick([ri(7, 9), ri(11, 29)])];
  return { q: `${a} + ${b}`, ans: a + b, kind: 'add', tip: addTip(a, b) };
}
function sub(L, neg) {
  if (neg && Math.random() < 0.6) {
    const a = ri(1, 9), b = a + ri(2, 9);
    if (L >= 4 && Math.random() < 0.4) { const c = -ri(2, 9), d = ri(2, 9); return { q: `${F(c)} − ${d}`, ans: c - d, kind: 'neg', tip: 'Start below zero and move further left on the number line.' }; }
    return { q: `${a} − ${b}`, ans: a - b, kind: 'neg', tip: subTip(a, b) };
  }
  const b = L === 1 ? ri(2, 9) : L === 2 ? ri(4, 9) : pick([ri(7, 9), ri(11, 29)]);
  const ans = L === 1 ? ri(1, 10) : L === 2 ? ri(8, 35) : ri(12, 60);
  return { q: `${ans + b} − ${b}`, ans, kind: 'sub', tip: subTip(ans + b, b) };
}
function mul(L, neg) {
  const top = L === 1 ? 5 : L === 2 ? 10 : 12;
  let a = ri(2, top), b = ri(2, L === 1 ? 10 : top);
  if (neg && Math.random() < 0.45) { if (Math.random() < 0.5) a = -a; else b = -b; if (L >= 4 && Math.random() < 0.35) { a = -Math.abs(a); b = -Math.abs(b); } }
  return { q: `${F(a)} × ${P(b)}`, ans: a * b, kind: neg && (a < 0 || b < 0) ? 'neg' : 'mul', tip: mulTip(a, b) };
}
function div(L, neg) {
  const top = L === 1 ? 5 : L === 2 ? 10 : 12;
  let d = ri(2, top), q = ri(2, L === 1 ? 10 : top);
  if (neg && Math.random() < 0.45) { if (Math.random() < 0.5) q = -q; else d = -d; }
  const n = d * q;
  return { q: `${F(n)} ÷ ${P(d)}`, ans: q, kind: neg && (n < 0 || d < 0) ? 'neg' : 'div', tip: divTip(n, d, q) };
}
/* □ + b = c, □ − b = c, a × □ = c: one-step equations done in your head. */
function missing(L, neg) {
  const r = Math.random();
  if (r < 0.34) { const b = ri(3, L >= 3 ? 25 : 9), x = neg && Math.random() < 0.4 ? -ri(1, 9) : ri(2, L >= 3 ? 40 : 12);
    return { q: `${BOX} + ${b} = ${F(x + b)}`, ans: x, kind: 'miss', tip: `Undo + ${b} with − ${b}: ${F(x + b)} − ${b} = ${F(x)}.` }; }
  if (r < 0.67) { const b = ri(3, L >= 3 ? 25 : 9), x = ri(b + 1, b + (L >= 3 ? 40 : 12));
    return { q: `${BOX} − ${b} = ${x - b}`, ans: x, kind: 'miss', tip: `Undo − ${b} with + ${b}: ${x - b} + ${b} = ${x}.` }; }
  const a = ri(2, L === 1 ? 5 : L === 2 ? 10 : 12), x = neg && Math.random() < 0.35 ? -ri(2, 10) : ri(2, L === 1 ? 10 : 12);
  return { q: `${a} × ${BOX} = ${F(a * x)}`, ans: x, kind: 'miss', tip: `Undo × ${a} with ÷ ${a}: ${F(a * x)} ÷ ${a} = ${F(x)}.` };
}

/* One fact at level L (1 Easy … 4 Expert). allowNeg: the "Include negative integers" setting. */
export function makeFact(L, allowNeg = true) {
  const neg = L >= 3 && allowNeg;
  const w = L === 1 ? [3, 3, 2, 1, 1] : [2, 2, 3, 2, 2];
  const fns = [add, sub, mul, div, missing], pool = [];
  fns.forEach((f, i) => { for (let k = 0; k < w[i]; k++) pool.push(f); });
  return pick(pool)(L, neg);
}

/* A whole round's worth, with no fact repeated back to back. */
export function factDeck(L, allowNeg, n = 40) {
  const out = [];
  while (out.length < n) { const f = makeFact(L, allowNeg); if (!out.length || out[out.length - 1].q !== f.q) out.push(f); }
  return out;
}

export const KIND_NAMES = { add: 'Adding', sub: 'Subtracting', mul: 'Times tables', div: 'Dividing', neg: 'Negative numbers', miss: 'Missing numbers' };
