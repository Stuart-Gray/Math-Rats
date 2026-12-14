/* Cheese Dash: a 45-second mental-math speed round between rooms (and from the title screen
   for practice). Type the answer on the keypad or keyboard; a right answer is accepted the moment
   it's typed. Every right answer is +1 cheese, and every 5 in a row is +2 more. Misses come back
   on the results card with a mental-math trick. Levels adapt on their own (stats.dash.lvl). */
import { $ } from '../lib/util.js';
import { F } from '../maths/format.js';
import { factDeck, KIND_NAMES } from '../maths/facts.js';
import { LEVEL_NAMES } from '../maths/generator.js';
import { settings, stats, saveStats, saveRun } from '../progress/storage.js';
import { game } from '../game/state.js';
import { sfx } from '../audio/audio.js';
import { syncPause, updateHud } from './screens.js';
import { award, playedToday } from './stickers.js';

export const DASH_SECONDS = 45;
let run = null;   // the round in progress
export const dashOpen = () => !$('dash').hidden;

export function dashLevel() { return settings.adaptive ? stats.dash.lvl : settings.level; }

/* opts: { practice, onDone } */
export function openDash(opts = {}) {
  run = { opts, stage: 'intro' };
  const best = stats.dash.best;
  $('dashBody').innerHTML = `
    <div class="k">${opts.practice ? 'Practice round' : 'Between rooms'}</div>
    <h2 class="title dash-title">Cheese Dash!</h2>
    <p class="lede">${opts.practice ? 'Velma has laid out a cheese trail.' : 'On the way through the mouse hole, Velma spots a cheese trail!'} Answer as many as you can in <b>${DASH_SECONDS} seconds</b>, all in your head.</p>
    <ul class="dash-rules"><li>🧀 Each right answer: <b>+1 cheese</b></li><li>🔥 Every 5 in a row: <b>+2 bonus</b></li><li>⏭ Stuck? Tap <b>Pass</b> and keep going</li></ul>
    <p class="muted small">Level: ${LEVEL_NAMES[dashLevel()]}${best ? ` · Your best: ${best}` : ''}</p>
    <div class="row"><button class="btn-main" id="dashGo">Ready, set, squeak!</button><button class="btn-ghost" id="dashSkip">${opts.practice ? 'Not now' : 'Skip to the next room'}</button></div>`;
  $('dash').hidden = false; syncPause();
  $('dashGo').onclick = start; $('dashSkip').onclick = () => close(false);
  setTimeout(() => $('dashGo').focus({ preventScroll: true }), 50);
}

function start() {
  sfx('tap');
  Object.assign(run, { stage: 'play', lvl: dashLevel(), deck: factDeck(dashLevel(), settings.negatives !== false, 80), i: 0,
    right: 0, wrong: 0, row: 0, bonus: 0, cheese: 0, misses: [], kinds: {}, typed: '', t0: performance.now(), left: DASH_SECONDS });
  $('dashBody').innerHTML = `
    <div class="dash-top"><div class="dash-score"><span class="k">Right</span><b id="dScore">0</b></div>
      <div class="dash-timer"><div class="dash-bar"><span id="dBar"></span></div><span id="dTime">${DASH_SECONDS}</span></div>
      <div class="dash-score"><span class="k">In a row</span><b id="dRow">0</b></div></div>
    <div class="dash-q" id="dQ" aria-live="polite"></div>
    <div class="dash-ans" id="dAns" aria-label="Your answer">&nbsp;</div>
    <div class="dash-msg" id="dMsg"></div>
    <div class="dash-pad" id="dPad">${['7', '8', '9', '4', '5', '6', '1', '2', '3', '±', '0', '⌫'].map(k => `<button type="button" data-k="${k}" aria-label="${k === '±' ? 'Make negative or positive' : k === '⌫' ? 'Delete' : k}">${k}</button>`).join('')}
      <button type="button" class="pass" data-k="pass">Pass</button><button type="button" class="enter" data-k="enter">Check ✓</button></div>`;
  $('dPad').querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); key(b.dataset.k); }));
  show(); tick();
}

const cur = () => run.deck[run.i % run.deck.length];
function show() {
  run.typed = ''; $('dQ').innerHTML = cur().q.includes('dbox') ? cur().q : `${cur().q} = <span class="dbox">?</span>`;
  paintAns();
}
function paintAns() { $('dAns').innerHTML = run.typed ? run.typed.replace('-', '−') : '&nbsp;'; $('dAns').classList.toggle('neg', run.typed.startsWith('-')); }
function tally(kind, ok) { const k = run.kinds[kind] || (run.kinds[kind] = { r: 0, w: 0 }); if (ok) k.r++; else k.w++; }

function key(k) {
  if (!run || run.stage !== 'play') return;
  if (/^\d$/.test(k)) { if (run.typed.replace('-', '').length < 4) run.typed += k; sfx('key'); }
  else if (k === '±') { run.typed = run.typed.startsWith('-') ? run.typed.slice(1) : '-' + run.typed; sfx('pop'); }
  else if (k === '⌫') { run.typed = run.typed.slice(0, -1); sfx('key'); }
  else if (k === 'pass') { miss(true); return; }
  else if (k === 'enter') { if (run.typed && run.typed !== '-') { if (Number(run.typed) === cur().ans) hit(); else miss(false); } return; }
  paintAns();
  if (run.typed && run.typed !== '-' && Number(run.typed) === cur().ans) hit();
}
function hit() {
  const f = cur(); run.right++; run.row++; run.cheese++; tally(f.kind, true);
  let msg = '';
  if (run.row % 5 === 0) { run.cheese += 2; run.bonus += 2; msg = `🔥 ${run.row} in a row! +2 bonus cheese`; sfx('level'); } else sfx('crumb');
  $('dScore').textContent = run.right; $('dRow').textContent = run.row;
  flash('good', msg || '🧀 +1');
  run.i++; show();
}
function miss(passed) {
  const f = cur(); run.wrong++; run.row = 0; tally(f.kind, false);
  if (!run.misses.some(m => m.q === f.q)) run.misses.push(f);
  $('dRow').textContent = 0;
  flash('oops', `${passed ? 'Passed.' : 'Not quite.'} It was <b>${F(f.ans)}</b>.`);
  sfx(passed ? 'tap' : 'oops');
  run.i++; show();
}
let flashT = null;
function flash(cls, html) {
  const m = $('dMsg'); m.className = 'dash-msg ' + cls; m.innerHTML = html;
  const a = $('dAns'); a.classList.remove('hit', 'shake'); void a.offsetWidth; a.classList.add(cls === 'good' ? 'hit' : 'shake');
  clearTimeout(flashT); flashT = setTimeout(() => { m.innerHTML = ''; }, 1400);
}

function tick() {
  if (!run || run.stage !== 'play') return;
  // the clock stops while the tab is hidden, so a phone call doesn't eat her round
  const now = performance.now(); if (document.hidden) run.t0 = now - (DASH_SECONDS - run.left) * 1000;
  run.left = Math.max(0, DASH_SECONDS - (now - run.t0) / 1000);
  $('dTime').textContent = Math.ceil(run.left); $('dBar').style.transform = `scaleX(${run.left / DASH_SECONDS})`;
  $('dBar').parentNode.classList.toggle('low', run.left < 10);
  if (run.left <= 0) { finish(); return; }
  requestAnimationFrame(tick);
}

function finish() {
  run.stage = 'done'; sfx('fanfare');
  const D = stats.dash, tries = run.right + run.wrong, acc = tries ? run.right / tries : 0;
  const newBest = run.right > D.best;
  D.rounds++; D.right += run.right; D.wrong += run.wrong; D.best = Math.max(D.best, run.right);
  Object.entries(run.kinds).forEach(([k, v]) => { const t = D.kinds[k] || (D.kinds[k] = { r: 0, w: 0 }); t.r += v.r; t.w += v.w; });
  D.history.unshift({ at: Date.now(), right: run.right, wrong: run.wrong, lvl: run.lvl }); D.history = D.history.slice(0, 20);
  // adaptive: a strong round moves up, a tough one moves down
  let lv = '';
  if (settings.adaptive) {
    if (run.right >= 15 && acc >= 0.85 && D.lvl < 4) { D.lvl++; lv = 'up'; }
    else if ((run.right < 6 || acc < 0.6) && D.lvl > 1) { D.lvl--; lv = 'down'; }
  }
  saveStats();
  if (!run.opts.practice) { game.cheese += run.cheese; updateHud(); saveRun(game); }
  playedToday();
  if (run.right >= 10) award('dash10'); if (run.right >= 20) award('dash20'); if (run.right >= 30) award('dash30');
  if (run.right >= 8 && run.wrong === 0) award('dashPerfect');

  const cheer = run.right >= 20 ? 'Velma is doing zoomies. Louise is pretending not to be impressed. She is very impressed.'
    : run.right >= 10 ? 'Louise counts the cheese twice, just to be sure. It’s a lot of cheese.'
    : run.right >= 1 ? 'Every crumb counts! Speed comes with practice, and so does cheese.'
    : 'Warm-up round! The cheese trail will be here next time too.';
  const tips = run.misses.slice(0, 3).map(f => `<li><span class="dq">${f.q.replace('<span class="dbox">?</span>', '□')}${f.q.includes('dbox') ? '' : ' = '}<b>${f.q.includes('dbox') ? ` → □ = ${F(f.ans)}` : F(f.ans)}</b></span><span class="muted">${f.tip}</span></li>`).join('');
  $('dashBody').innerHTML = `
    <div class="k">Time's up!</div>
    <h2 class="title dash-title">${newBest && D.rounds > 1 ? 'New best score!' : run.right >= 10 ? 'Squeak-tacular dash!' : 'Nice dash!'}</h2>
    <div class="stats"><div class="stat"><span class="k">Right</span><b>${run.right}</b></div><div class="stat"><span class="k">Accuracy</span><b>${tries ? Math.round(acc * 100) + '%' : '—'}</b></div>
      <div class="stat"><span class="k">${run.opts.practice ? 'Best' : 'Cheese'}</span><b>${run.opts.practice ? D.best : '+' + run.cheese}</b></div></div>
    <p class="lede" style="font-size:16px">${cheer}${lv === 'up' ? ` <b>Level up:</b> the next dash is ${LEVEL_NAMES[D.lvl]}.` : lv === 'down' ? ` Next dash will be a bit friendlier.` : ''}</p>
    ${tips ? `<div class="dash-tips"><h3 class="h3">Louise's speedy tricks</h3><ul>${tips}</ul></div>` : ''}
    <div class="row"><button class="btn-main" id="dashNext">${run.opts.practice ? 'Back to the title' : 'On to the next room'}</button>${run.opts.practice ? '<button class="btn-ghost" id="dashAgain">Dash again</button>' : ''}</div>`;
  $('dashNext').onclick = () => close(true);
  if ($('dashAgain')) $('dashAgain').onclick = () => { const o = run.opts; openDash(o); };
  setTimeout(() => $('dashNext').focus({ preventScroll: true }), 50);
}

function close(played) {
  const done = run && run.opts.onDone; run = null;
  $('dash').hidden = true; syncPause(); sfx('tap');
  if (done) done(played);
}

export function setupDash() {
  document.addEventListener('keydown', e => {
    if (!run || run.stage !== 'play' || $('dash').hidden) return;
    if (/^\d$/.test(e.key)) key(e.key);
    else if (e.key === '-' || e.key === '−') key('±');
    else if (e.key === 'Backspace') key('⌫');
    else if (e.key === 'Enter') key('enter');
    else if (e.key === ' ') key('pass');
    else return;
    e.preventDefault(); e.stopPropagation();
  }, true);
}

/* For the grown-ups' report. */
export function dashReport() {
  const D = stats.dash; if (!D.rounds) return '';
  const tries = D.right + D.wrong;
  const kinds = Object.entries(D.kinds).filter(([, v]) => v.r + v.w >= 5).map(([k, v]) => ({ k, acc: v.r / (v.r + v.w), n: v.r + v.w }));
  kinds.sort((a, b) => a.acc - b.acc);
  const tricky = kinds.length && kinds[0].acc < 0.9 ? `${KIND_NAMES[kinds[0].k]} (${Math.round(kinds[0].acc * 100)}% right)` : 'Nothing stands out yet';
  return { rounds: D.rounds, best: D.best, acc: tries ? Math.round(100 * D.right / tries) : 0, avg: (D.right / D.rounds).toFixed(1), lvl: LEVEL_NAMES[D.lvl], tricky,
    recent: D.history.slice(0, 6).map(h => h.right).join(', ') };
}
