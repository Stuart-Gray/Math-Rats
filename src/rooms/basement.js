/* The Basement: down the laundry chute into a cozy, rumbly basement. A washing machine that eats
   socks, shelves of peanut butter and jam, a water heater, a laundry line and a dangling bulb.
   The puzzle twist is the Rat-o-matic: a machine that takes x, does each operation in order and
   spits out the answer. Its sign shows the chain forwards; once solved, it runs backwards
   (the undo chain: opposite operations in reverse order, shoes before socks). */
import { THREE } from '../lib/three.js';
import { world } from '../game/state.js';
import { room, mesh, mat, box, cyl, addCol, makeDoor, D } from './world.js';
import { canvasTex, labelSprite, text, ell } from './decor.js';
import { F, plainEq } from '../maths/format.js';
import { opChain, undoChain, runChain } from '../maths/chain.js';

/* ---------- the Rat-o-matic ---------- */
const MX0 = 0.6, MX1 = 8.2, MZ = -6.7, PIPE_Y = 2.3;
const OP_COL = { '+': 0x5f9272, '−': 0xd9536f, '×': 0x3f6fb0, '÷': 0xf0a92e };

/* Draw a row of tokens: values in circles, operations in boxes, arrows between. dir 1 = left to right. */
function chainRow(g, w, y, toks, dir, color) {
  const n = toks.length, step = Math.min(220, (w - 80) / Math.max(1, n - 1)), x0 = w / 2 - step * (n - 1) / 2;
  const xs = toks.map((_, i) => dir > 0 ? x0 + i * step : x0 + (n - 1 - i) * step);
  for (let i = 0; i < n - 1; i++) { // arrows
    const a = xs[i] + dir * 58, b = xs[i + 1] - dir * 58; g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 7;
    g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.stroke(); g.beginPath(); g.moveTo(b + dir * 4, y); g.lineTo(b - dir * 18, y - 13); g.lineTo(b - dir * 18, y + 13); g.closePath(); g.fill();
  }
  toks.forEach((t, i) => { const x = xs[i];
    if (t.op) { g.fillStyle = t.q ? '#d6cfc4' : '#' + OP_COL[t.op].toString(16).padStart(6, '0'); g.fillRect(x - 56, y - 40, 112, 80); text(g, t.q ? '?' : `${t.op} ${t.n}`, x, y + 2, t.q ? 52 : 44, '#fff', { font: 'sans-serif', weight: '900' }); }
    else { ell(g, x, y, 52, 44, '#fffaf0'); g.strokeStyle = color; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, 52, 44, 0, 0, 7); g.stroke(); text(g, t.v, x, y + 2, t.v.length > 3 ? 34 : 46, '#3a2438', { font: 'sans-serif', weight: '900' }); }
  });
}

function ratomatic() {
  const cx = (MX0 + MX1) / 2, steel = { metalness: 0.55, roughness: 0.35 };
  box(MX1 - MX0, 0.6, 1.8, cx, 0, MZ, 0x7a6a5a);                                            // base (collides)
  addCol(cx, MZ + 0.2, MX1 - MX0 + 0.2, 2.2);
  // hopper on the left, where x goes in
  const hx = MX0 + 0.6;
  const hop = mesh(new THREE.CylinderGeometry(0.75, 0.2, 1.1, 20, 1, true), mat(0xc9ccd1, { ...steel, side: THREE.DoubleSide })); hop.position.set(hx, PIPE_Y + 0.75, MZ); room.add(hop);
  box(0.3, PIPE_Y - 0.6, 0.3, hx, 0.6, MZ, 0x8d8a80, { collide: false, opts: steel });
  // the pipe along the top, and the output chute down to a tray on the right
  const pipe = mesh(new THREE.CylinderGeometry(0.16, 0.16, MX1 - MX0 - 1.2, 14), mat(0xb87333, steel)); pipe.rotation.z = Math.PI / 2; pipe.position.set(cx, PIPE_Y, MZ); room.add(pipe);
  const ox = MX1 - 0.5;
  const chute = mesh(new THREE.CylinderGeometry(0.16, 0.16, PIPE_Y - 0.9, 14), mat(0xb87333, steel)); chute.position.set(ox, (PIPE_Y + 0.9) / 2, MZ + 0.4); chute.rotation.x = 0.35; room.add(chute);
  box(1.0, 0.25, 0.9, ox, 0.6, MZ + 0.85, 0x5b5f68, { collide: false, opts: steel });
  // a big lever and a cheese-wheel pressure gauge, because every machine needs those
  box(0.12, 1.4, 0.12, MX0 + 0.1, 0.6, MZ + 0.7, 0x3a2a22, { collide: false }); const knob = mesh(new THREE.SphereGeometry(0.17, 10, 8), mat(0xd9363f)); knob.position.set(MX0 + 0.1, 2.05, MZ + 0.7); room.add(knob);
  const gauge = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 20), mat(0xffd34d)); gauge.rotation.x = Math.PI / 2; gauge.position.set(cx, PIPE_Y + 0.75, MZ + 0.1); room.add(gauge);
  const needle = mesh(new THREE.BoxGeometry(0.03, 0.26, 0.02), mat(0x3a2438)); needle.position.set(cx, PIPE_Y + 0.75, MZ + 0.16); room.add(needle);
  needle.geometry.translate(0, 0.11, 0);

  const stations = new THREE.Group(); room.add(stations);
  const labels = new THREE.Group(); room.add(labels);
  const gears = [];
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xb06d00, emissiveIntensity: 0.8 })); room.add(ball);
  let backwards = false;

  // the sign on the wall above it
  const signCanvas = document.createElement('canvas'); signCanvas.width = 1024; signCanvas.height = 340;
  const signTex = new THREE.CanvasTexture(signCanvas); signTex.encoding = THREE.sRGBEncoding;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.2), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.3 }));
  sign.position.set(cx, 5.6, -D / 2 + 0.1); room.add(sign);
  const frame = mesh(new THREE.BoxGeometry(6.9, 2.5, 0.06), mat(0x4a3424), { cast: false }); frame.position.set(cx, 5.6, -D / 2 + 0.03); room.add(frame);
  function drawSign(top, bottom, note) {
    const g = signCanvas.getContext('2d'), w = 1024, h = 340;
    g.fillStyle = '#2f3a3a'; g.fillRect(0, 0, w, h);
    text(g, 'THE RAT-O-MATIC', w / 2, 36, 40, '#ffd34d', { font: 'sans-serif', weight: '900' });
    if (top) chainRow(g, w, 125, top, 1, '#f3ede2'); else text(g, note[0], w / 2, 125, 38, '#f3ede2', { font: 'sans-serif' });
    if (bottom) chainRow(g, w, 262, bottom, -1, '#9fe0a8'); else text(g, note[1], w / 2, 262, 34, '#9fe0a8', { font: 'sans-serif' });
    signTex.needsUpdate = true;
  }

  function build(chain, inLabel, outLabel) {
    [stations, labels].forEach(gr => { while (gr.children.length) { const o = gr.children.pop(); o.traverse(n => { if (n.isSprite) { n.material.map.dispose(); n.material.dispose(); } }); } });
    gears.length = 0;
    const n = chain.length, span = MX1 - MX0 - 2.6;
    chain.forEach((s, i) => {
      const x = MX0 + 1.4 + (n === 1 ? span / 2 : span * i / (n - 1));
      const body = mesh(new THREE.BoxGeometry(1.3, 1.5, 1.3), mat(s.q ? 0x8d8a80 : OP_COL[s.op], { roughness: 0.5 })); body.position.set(x, 0.6 + 0.75, MZ); stations.add(body);
      const lid = mesh(new THREE.BoxGeometry(1.4, 0.15, 1.4), mat(0x3a3a40, { metalness: 0.4 })); lid.position.set(x, 2.15, MZ); stations.add(lid);
      const gear = new THREE.Group(); gear.position.set(x, 1.35, MZ + 0.68); stations.add(gear); gears.push(gear);
      gear.add(mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 16), mat(0xd8b24a, { metalness: 0.7, roughness: 0.3 })).rotateX(Math.PI / 2));
      for (let k = 0; k < 8; k++) { const t = mesh(new THREE.BoxGeometry(0.12, 0.14, 0.08), mat(0xd8b24a, { metalness: 0.7, roughness: 0.3 })); const a = k / 8 * Math.PI * 2; t.position.set(Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0); t.rotation.z = a; gear.add(t); }
      const l = labelSprite(s.q ? '?' : `${s.op} ${s.n}`, { h: 0.42, bg: '#fffaf0' }); l.position.set(x, 2.75, MZ + 0.4); labels.add(l);
    });
    const li = labelSprite(inLabel, { h: 0.45, bg: '#ffe9a8' }); li.position.set(hx, PIPE_Y + 1.75, MZ); labels.add(li);
    const lo = labelSprite(outLabel, { h: 0.45, bg: '#ffe9a8' }); lo.position.set(ox, 1.55, MZ + 1.1); labels.add(lo);
  }

  world.anim.push((t, dt) => {
    gears.forEach((g, i) => { g.rotation.z += dt * (backwards ? 1.6 : -1.6) * (i % 2 ? -1 : 1); });
    needle.rotation.z = Math.sin(t * 1.3) * 0.7;
    // the ball runs hopper -> pipe -> chute -> tray (forwards), or the other way once solved
    let k = (t * 0.22) % 1; if (backwards) k = 1 - k;
    const a = 0.55, px0 = hx, px1 = ox;
    if (k < 0.15) ball.position.set(px0, PIPE_Y + 1.0 - (k / 0.15) * 1.0, MZ);
    else if (k < 0.15 + a) ball.position.set(px0 + (px1 - px0) * (k - 0.15) / a, PIPE_Y, MZ);
    else { const f = (k - 0.15 - a) / (1 - 0.15 - a); ball.position.set(ox, PIPE_Y - f * (PIPE_Y - 0.95), MZ + 0.1 + f * 0.75); }
    ball.material.color.set(backwards ? 0x7fe08a : 0xffd34d); ball.material.emissive.set(backwards ? 0x2a7a30 : 0xb06d00);
  });

  const blank = [{ q: 1 }, { q: 1 }];
  build(blank, 'x', '?');
  drawSign([{ v: 'x' }, { op: '?', q: 1 }, { op: '?', q: 1 }, { v: '?' }], null, ['', 'Tap the ring to switch me on!']);

  world.props.machine = {
    show(p) {
      backwards = false;
      const ch = opChain(p);
      if (!ch) { build(blank, 'x', '?'); drawSign(null, null, [plainEq(p.eq), 'x’s on both sides! Gather them first, then undo.']); return; }
      build(ch, 'x', F(p.c));
      drawSign([{ v: 'x' }, ...ch, { v: F(p.c) }], null, ['', `To find x, run me backwards from ${F(p.c)}!`]);
    },
    solve(p) {
      backwards = true;
      const ch = opChain(p);
      if (!ch) { build(blank, F(p.x), F(p.c)); drawSign(null, null, [plainEq(p.eq), `Solved! x = ${F(p.x)}`]); return; }
      const fwd = runChain(p.x, ch), un = undoChain(ch), back = runChain(p.c, un);
      build(ch, F(p.x), F(p.c));
      const row = (vals, ops) => vals.flatMap((v, i) => i < ops.length ? [{ v: F(v) }, ops[i]] : [{ v: F(v) }]);
      drawSign(row(fwd, ch), row(back, un), null);
    },
  };
}

/* ---------- the rest of the basement ---------- */
function washer() {
  const x = -9.3, z = -3.6, s = 2.6, h = 2.9;
  const body = box(s, h, s, x, 0, z, 0xf3f1ec, { opts: { roughness: 0.35 } });
  box(s + 0.02, 0.5, s * 0.9, x, h - 0.5, z, 0xdedad2, { collide: false });
  [0x5f9272, 0xd9536f].forEach((c, i) => { const k = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 14), mat(c)); k.rotation.z = Math.PI / 2; k.position.set(x + s / 2 + 0.05, h - 0.25, z - 0.6 + i * 0.5); room.add(k); });
  // porthole facing into the room, with socks tumbling round inside
  const fx = x + s / 2 + 0.02;
  const rim = mesh(new THREE.TorusGeometry(0.82, 0.12, 10, 28), mat(0xc9ccd1, { metalness: 0.7, roughness: 0.3 })); rim.rotation.y = Math.PI / 2; rim.position.set(fx + 0.04, 1.35, z); room.add(rim);
  const sockTex = canvasTex(256, 256, (g, w) => { ell(g, w / 2, w / 2, w / 2, w / 2, '#3d5f86');
    ['#ffd34d', '#d9536f', '#f3ede2', '#8fd0a8', '#b98cf0'].forEach((c, i) => { const a = i * 1.26; g.save(); g.translate(w / 2 + Math.cos(a) * 62, w / 2 + Math.sin(a) * 62); g.rotate(a); g.fillStyle = c; g.fillRect(-14, -36, 28, 56); g.fillRect(-14, 10, 44, 24); g.restore(); });
    for (let i = 0; i < 14; i++) ell(g, (i * 71) % w, (i * 43) % w, 10, 10, 'rgba(255,255,255,.5)'); });
  const drum = new THREE.Mesh(new THREE.CircleGeometry(0.78, 28), new THREE.MeshStandardMaterial({ map: sockTex, roughness: 0.2, emissive: 0x223344, emissiveIntensity: 0.5 }));
  drum.rotation.y = Math.PI / 2; drum.position.set(fx + 0.01, 1.35, z); room.add(drum);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.78, 28), new THREE.MeshStandardMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.25, roughness: 0.05 }));
  glass.rotation.y = Math.PI / 2; glass.position.set(fx + 0.03, 1.35, z); room.add(glass);
  world.anim.push(t => { drum.rotation.x = t * 2.2; body.position.x = x + Math.sin(t * 40) * 0.008; });
}
function shelves() {
  const x = -10.1, z0 = 1.4, z1 = 5.6, cz = (z0 + z1) / 2, wood = 0x8a5a32;
  [0, 1.4, 2.8, 4.2].forEach(y => box(1.3, 0.12, z1 - z0, x, y + 0.4, cz, wood, { collide: false }));
  [z0, z1].forEach(z => box(1.3, 4.8, 0.12, x, 0, z, wood, { collide: false }));
  addCol(x, cz, 1.4, z1 - z0 + 0.2);
  const jar = (y, z, lid, fill) => { const j = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 14), mat(fill, { roughness: 0.4 })); j.position.set(x + 0.1, y + 0.71, z); room.add(j);
    const l = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14), mat(lid)); l.position.set(x + 0.1, y + 1.0, z); room.add(l); };
  for (let i = 0; i < 7; i++) jar(0, z0 + 0.4 + i * 0.55, 0xd9363f, 0xb07a3a);          // peanut butter
  for (let i = 0; i < 6; i++) jar(1.4, z0 + 0.5 + i * 0.6, 0xf3ede2, i % 2 ? 0x8a2448 : 0xc8414f); // jam
  // top shelf: an aged cheese wheel (the rats' favourite museum exhibit)
  const ch = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.45, 24), mat(0xf2c14e)); ch.rotation.z = Math.PI / 2; ch.position.set(x + 0.1, 3.5, cz); room.add(ch);
  const cut = mesh(new THREE.BoxGeometry(0.5, 0.62, 0.62), mat(0xffe08a)); cut.position.set(x + 0.32, 3.5, cz + 0.25); cut.rotation.x = 0.8; room.add(cut);
  for (let i = 0; i < 3; i++) box(0.9, 0.7, 0.9, x + 0.05, 4.6, z0 + 0.7 + i * 1.4, [0xc29a68, 0xb08a5a, 0xa47d4e][i], { collide: false });
}
function chuteAndPile() {
  // the laundry chute comes down the back wall and drops into a soft pile of clothes
  const x = -3.0, steel = { metalness: 0.6, roughness: 0.35 };
  box(1.4, 5.4, 1.0, x, 3.6, -D / 2 + 0.55, 0xa9aeb5, { collide: false, opts: steel });
  const mouth = mesh(new THREE.BoxGeometry(1.2, 0.9, 0.1), mat(0x2a2028)); mouth.position.set(x, 4.05, -D / 2 + 1.07); room.add(mouth);
  const flap = mesh(new THREE.BoxGeometry(1.3, 0.9, 0.05), mat(0xc9ccd1, steel)); flap.position.set(x, 4.5, -D / 2 + 1.12); flap.geometry.translate(0, -0.45, 0); room.add(flap);
  world.anim.push(t => { flap.rotation.x = -0.25 - Math.max(0, Math.sin(t * 0.7)) * 0.15; });
  const cloth = [0x3f6fb0, 0xd9536f, 0xf3ede2, 0x5f9272, 0xffd34d, 0xb98cf0, 0xe58fb3];
  for (let i = 0; i < 14; i++) { const c = mesh(new THREE.SphereGeometry(0.45 + (i % 3) * 0.12, 10, 8), mat(cloth[i % cloth.length], { roughness: 1 })); c.scale.set(1.3, 0.45, 1);
    c.position.set(x + Math.cos(i * 2.1) * (0.3 + (i % 4) * 0.25), 0.15 + (i % 3) * 0.12, -6.4 + Math.sin(i * 2.1) * 0.45); c.rotation.y = i; room.add(c); }
  addCol(x, -6.4, 2.6, 1.4);
}
function heater() {
  const x = -9.7, z = -6.8;
  cyl(0.8, 0.8, 4.2, x, 0, z, 0xd8d4cc, { collide: true, opts: { metalness: 0.3, roughness: 0.4 } });
  const top = mesh(new THREE.SphereGeometry(0.8, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xd8d4cc, { metalness: 0.3, roughness: 0.4 })); top.scale.y = 0.3; top.position.set(x, 4.2, z); room.add(top);
  const pilot = new THREE.Mesh(new THREE.CircleGeometry(0.14, 14), new THREE.MeshBasicMaterial({ color: 0x6fb0ff })); pilot.position.set(x + 0.36, 0.5, z + 0.71); pilot.rotation.y = 0.45; room.add(pilot);
  const glow = new THREE.PointLight(0x6fa8ff, 0.4, 4); glow.position.set(x + 0.6, 0.6, z + 1.1); room.add(glow);
  world.anim.push(t => { const k = 0.8 + Math.sin(t * 9) * 0.1 + Math.sin(t * 23) * 0.1; pilot.scale.setScalar(k); glow.intensity = 0.4 * k; });
}
function laundryLine() {
  const y = 5.4, z = -D / 2 + 0.5, x0 = -10.8, x1 = -4.8;
  const line = mesh(new THREE.CylinderGeometry(0.02, 0.02, x1 - x0, 6), mat(0xf3ede2), { cast: false }); line.rotation.z = Math.PI / 2; line.position.set((x0 + x1) / 2, y, z); room.add(line);
  const cols = [0xd9536f, 0xffd34d, 0x3f6fb0, 0x5f9272, 0xb98cf0];
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.position.set(x0 + 0.9 + i * 1.15, y, z); room.add(g);
    const leg = mesh(new THREE.BoxGeometry(0.28, 0.8, 0.05), mat(cols[i]), { cast: false }); leg.position.y = -0.42; g.add(leg);
    const foot = mesh(new THREE.BoxGeometry(0.42, 0.24, 0.05), mat(cols[i]), { cast: false }); foot.position.set(0.08, -0.72, 0); g.add(foot);
    const peg = mesh(new THREE.BoxGeometry(0.06, 0.18, 0.08), mat(0xc29a68), { cast: false }); g.add(peg);
    const ph = i * 1.3; world.anim.push(t => { g.rotation.z = Math.sin(t * 1.1 + ph) * 0.08; }); }
}
function bulb() {
  const cord = new THREE.Group(); cord.position.set(2, 9, 1.5); room.add(cord);
  const wire = mesh(new THREE.CylinderGeometry(0.015, 0.015, 3.6, 5), mat(0x1a1418), { cast: false }); wire.position.y = -1.8; cord.add(wire);
  const bm = new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffc861, emissiveIntensity: 1 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), bm); b.position.y = -3.7; cord.add(b);
  const l = new THREE.PointLight(0xffb066, 0.7, 16); l.position.y = -3.8; cord.add(l);
  world.anim.push(t => { cord.rotation.z = Math.sin(t * 0.8) * 0.05; cord.rotation.x = Math.sin(t * 0.57) * 0.04; });
}

export function buildBasement(R) {
  ratomatic();
  washer();
  shelves();
  chuteAndPile();
  heater();
  laundryLine();
  bulb();
  // an old rug, a stack of boxes and a forgotten tennis ball (excellent for chasing)
  const rugM = mesh(new THREE.PlaneGeometry(4.4, 3), mat(0x6a4a5a, { roughness: 1 }), { cast: false }); rugM.rotation.x = -Math.PI / 2; rugM.position.set(1.5, 0.012, 2.5); room.add(rugM);
  const rugB = mesh(new THREE.PlaneGeometry(3.8, 2.4), mat(0xa8805a, { roughness: 1 }), { cast: false }); rugB.rotation.x = -Math.PI / 2; rugB.position.set(1.5, 0.014, 2.5); room.add(rugB);
  box(1.6, 1.2, 1.4, 9.6, 0, 6.6, 0xb08a5a); box(1.2, 0.9, 1.1, 9.6, 1.2, 6.6, 0xc29a68, { collide: false });
  const ball = mesh(new THREE.SphereGeometry(0.28, 14, 10), mat(0xd7f04a, { roughness: 0.9 })); ball.position.set(5.5, 0.28, 5.2); room.add(ball);
  makeDoor(R.door);
}
