/* The sticker book of rat discoveries, the "New sticker!" toast and the daily streak strip.
   One sticker for every puzzle spot in the house (built from ROOMS, so new rooms get stickers
   automatically) plus stickers for streaks, Cheese Dash scores and little rat triumphs. */
import { $ } from '../lib/util.js';
import { ROOMS } from '../rooms/data.js';
import { book, addSticker, hasSticker, markPlayed, streakNow, lastWeek } from '../progress/book.js';
import { sfx } from '../audio/audio.js';

/* What each puzzle spot gives a rat to treasure. Unknown spots get a star and the spot's name. */
const SPOT_ART = {
  jar: ['🍪', 'The cookie jar', 'One bag of seeds, crunched.'],
  fridge: ['🥛', 'Yogurt achieved', 'Best day of Velma’s life.'],
  toast: ['🍞', 'Toast crumbs', 'Louise regrets nothing.'],
  basket: ['🧦', 'Sock nest', 'Napping in it: later.'],
  piano: ['🎹', 'Piano dance', 'Velma says she wasn’t dancing.'],
  cat: ['🐱', 'Tiptoe past the cat', 'He didn’t even twitch.'],
  vanity: ['💧', 'Drip counter', 'Counting is basically fixing.'],
  tub: ['🦆', 'A toy friend', 'The duck squeaked back.'],
  loo: ['🧻', 'Cardboard tube home', 'Please forward the mail.'],
  machine: ['⚙️', 'The Rat-o-matic', 'It runs backwards, too!'],
  washer: ['🧺', 'Warm sock pile', 'Never leaving.'],
  jars: ['🥜', 'Peanut butter paws', 'Sticky paws, full heart.'],
  seesaw: ['⚖️', 'Perfect balance', 'One seed for you, one for me.'],
  carrots: ['🥕', 'A giant carrot', 'Bigger than Velma.'],
  sunflower: ['🌻', 'Cheekfuls of seeds', 'Seven in each cheek.'],
  trunk: ['🫖', 'Tiny teacup treasure', 'And a single peanut!'],
  thermo: ['🌡️', 'Below zero', 'Cold tail, warm heart.'],
  music: ['🎵', 'Our song', 'We have a song?'],
};
const SPECIAL = [
  ['crumb', '🧀', 'First cheese crumb', 'Every crumb hides a joke.'],
  ['jokes10', '😂', 'Joke collector', 'Ten jokes in one run.'],
  ['head', '✨', 'In my head', 'Solved a puzzle with no working.'],
  ['head5', '🧠', 'Big brain rat', 'Five puzzles solved in your head.'],
  ['negative', '🧊', 'Below-zero answer', 'Found an x under zero.'],
  ['cleanroom', '🧹', 'Clean sweep', 'A whole room, all first try.'],
  ['levelup', '⬆️', 'Level up', 'The numbers got bigger.'],
  ['expert', '🏆', 'Expert rat', 'Reached Expert on a puzzle type.'],
  ['zoomies', '🌀', 'Zoomies!', 'A full lap of the bathroom.'],
  ['dash10', '🏃', 'Dash 10', '10 right in one Cheese Dash.'],
  ['dash20', '⚡', 'Dash 20', '20 right in one Cheese Dash.'],
  ['dash30', '🚀', 'Dash 30', '30 right in one Cheese Dash!'],
  ['dashPerfect', '🎯', 'Perfect Dash', '8 or more right with no misses.'],
  ['streak3', '📅', '3 days in a row', 'Came back three days running.'],
  ['streak7', '🌟', 'A whole week', 'Seven days in a row!'],
  ['streak14', '🏅', 'Two whole weeks', 'Fourteen days in a row!'],
  ['streak30', '👑', 'Rat royalty', 'Thirty days in a row!'],
  ['stash', '🫐', 'The Legendary Snack Stash', 'One perfect blueberry, shared.'],
];

export function catalogue() {
  const rooms = ROOMS.map(R => ({ title: R.name, items: R.puzzles.map(p => {
    const a = SPOT_ART[p.id] || ['⭐', p.name, R.name];
    return { id: 'spot:' + p.id, e: a[0], n: a[1], d: a[2] };
  }) }));
  return [...rooms, { title: 'Special stickers', items: SPECIAL.map(([id, e, n, d]) => ({ id, e, n, d })) }];
}
const findSticker = id => catalogue().flatMap(g => g.items).find(s => s.id === id);

/* ---------- toast: "New sticker!" above everything, one at a time ---------- */
const toastQ = []; let toastOn = false;
function pumpToast() {
  if (toastOn || !toastQ.length) return;
  const s = toastQ.shift(), el = $('toast'); toastOn = true;
  el.innerHTML = `<span class="stk mini" aria-hidden="true">${s.e}</span><span><span class="k">New sticker!</span><b>${s.n}</b></span>`;
  el.hidden = false; void el.offsetWidth; el.classList.add('on'); sfx('sparkle');
  setTimeout(() => { el.classList.remove('on'); setTimeout(() => { el.hidden = true; toastOn = false; pumpToast(); }, 350); }, 2600);
}
export function award(id) {
  if (!addSticker(id)) return false;
  const s = findSticker(id); if (s) { toastQ.push(s); pumpToast(); }
  return true;
}

/* Count today as a play day; award streak stickers. Returns the streak the first time each day. */
export function playedToday() {
  const s = markPlayed();
  if (s) [3, 7, 14, 30].forEach(n => { if (s >= n) award('streak' + n); });
  return s;
}

/* ---------- the sticker book page (a tab in the joke book) ---------- */
export function renderStickers() {
  const groups = catalogue(), all = groups.flatMap(g => g.items), got = all.filter(s => hasSticker(s.id)).length;
  $('stickerCount').textContent = `${got} of ${all.length} collected`;
  $('stickerGrid').innerHTML = groups.map(g => `<section class="stk-group"><h3 class="h3">${g.title}</h3><div class="stk-row">${g.items.map((s, i) => hasSticker(s.id)
    ? `<figure class="stk-card" style="--r:${((i * 37) % 11) - 5}deg"><span class="stk" aria-hidden="true">${s.e}</span><figcaption><b>${s.n}</b><small>${s.d}</small></figcaption></figure>`
    : `<figure class="stk-card locked"><span class="stk" aria-hidden="true">?</span><figcaption><b>Not found yet</b><small>${g.title === 'Special stickers' ? s.d : 'Solve a puzzle here'}</small></figcaption></figure>`).join('')}</div></section>`).join('');
}

/* ---------- daily streak strip on the title screen ---------- */
const DAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export function renderStreak() {
  const s = streakNow(), el = $('streak');
  const msg = s.today ? (s.streak > 1 ? `<b>${s.streak} days in a row!</b> See you tomorrow.` : `<b>You played today!</b> Come back tomorrow to start a streak.`)
    : s.alive ? `<b>${s.streak}-day streak.</b> Play today to keep it going!`
    : book.days.length ? `<b>Welcome back!</b> Solve a puzzle to start a new streak.` : `<b>Play on different days</b> to build a streak and earn stickers.`;
  el.innerHTML = `<div class="paws" aria-hidden="true">${lastWeek().map(d => { const [y, m, dd] = d.k.split('-').map(Number); const wd = DAY[new Date(y, m - 1, dd).getDay()];
    return `<span class="paw${d.on ? ' on' : ''}${d.today ? ' today' : ''}"><i>${d.on ? '🐾' : ''}</i><small>${wd}</small></span>`; }).join('')}</div><p>${msg}${book.best > 1 ? ` <span class="muted">Best: ${book.best} days.</span>` : ''}</p>`;
}
