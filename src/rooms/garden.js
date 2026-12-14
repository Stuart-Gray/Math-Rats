/* The Garden: out through the cat flap into the sunshine. A fence with sky above it, a vegetable
   patch, giant sunflowers (rat heaven), a birdbath, a garden gnome and butterflies.
   The puzzle twist is the balance seesaw: it loads up with the current puzzle, x's as seed sacks,
   added numbers as weights and taken-away numbers as balloons pulling up, so "do the same to
   both sides" is something she can see. It stays level because both sides are equal. */
import { THREE } from '../lib/three.js';
import { world } from '../game/state.js';
import { room, mesh, mat, box, cyl, addCol, makeDoor, W, D } from './world.js';
import { canvasTex, labelSprite, ell } from './decor.js';
import { F } from '../maths/format.js';

/* Sky and distant trees over the top of the fence, so it feels like outdoors. */
function skyOverFence(fenceH) {
  const draw = (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#8cc8ec'); sky.addColorStop(1, '#d8eef6'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { const x = w * (0.1 + i * 0.21), y = h * (0.18 + (i % 2) * 0.12); [0, 1, 2].forEach(k => ell(g, x + k * 34 - 34, y - (k === 1 ? 14 : 0), 46, 26, 'rgba(255,255,255,.92)')); }
    for (let x = -20; x < w + 40; x += 70) ell(g, x, h * 0.92, 60, 70 + (x * 7) % 30, x % 140 ? '#6f9e58' : '#5f8e4a');
  };
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, 9 - fenceH), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 300, draw) }));
  back.position.set(0, fenceH + (9 - fenceH) / 2, -D / 2 + 0.02); room.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(D, 9 - fenceH), new THREE.MeshBasicMaterial({ map: canvasTex(800, 300, draw) }));
  left.rotation.y = Math.PI / 2; left.position.set(-W / 2 + 0.02, fenceH + (9 - fenceH) / 2, 0); room.add(left);
  // pointed picket tops along the fence line
  const pm = mat(0xe9dcc2, { roughness: 0.8 });
  for (let x = -W / 2 + 0.4; x < W / 2; x += 0.8) { const p = mesh(new THREE.ConeGeometry(0.32, 0.5, 4), pm, { cast: false }); p.rotation.y = Math.PI / 4; p.position.set(x, fenceH + 0.2, -D / 2 + 0.12); room.add(p); }
  for (let z = -D / 2 + 0.4; z < D / 2; z += 0.8) { const p = mesh(new THREE.ConeGeometry(0.32, 0.5, 4), pm, { cast: false }); p.rotation.y = Math.PI / 4; p.position.set(-W / 2 + 0.12, fenceH + 0.2, z); room.add(p); }
  box(W, 0.18, 0.12, 0, fenceH - 0.09, -D / 2 + 0.1, 0xd9c8a8, { collide: false }); box(0.12, 0.18, D, -W / 2 + 0.1, fenceH - 0.09, 0, 0xd9c8a8, { collide: false });
}

/* ---------- the balance seesaw ---------- */
const SX = 1.5, SZ = -4.4, PIVOT = 1.0, HALF = 4.8, S = 1.25; // S scales the sacks and weights
function seesaw() {
  // the stand: a triangle of wood with a bolt
  const wood = 0xb5763e;
  const stand = mesh(new THREE.CylinderGeometry(0.02, 0.75, PIVOT, 3), mat(0x8a5a32)); stand.rotation.y = Math.PI / 2; stand.scale.set(1, 1, 0.6); stand.position.set(SX, PIVOT / 2, SZ); room.add(stand);
  addCol(SX, SZ, HALF * 2 + 0.4, 1.4);
  const beam = new THREE.Group(); beam.position.set(SX, PIVOT + 0.05, SZ); room.add(beam);
  beam.add(mesh(new THREE.BoxGeometry(HALF * 2, 0.16, 1.1), mat(wood, { roughness: 0.7 })));
  const bolt = mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.3, 12), mat(0xc9ccd1, { metalness: 0.7, roughness: 0.3 })); bolt.rotation.x = Math.PI / 2; bolt.position.y = -0.08; beam.add(bolt);
  // painted end stripes: L and R pans
  [-1, 1].forEach(s => { const b = mesh(new THREE.BoxGeometry(0.12, 0.18, 1.12), mat(s < 0 ? 0xd9536f : 0x3f6fb0)); b.position.x = s * (HALF - 0.1); beam.add(b); });
  const eq = labelSprite('=', { h: 0.6, bg: '#ffd34d' }); eq.position.set(0, 0.55, 0.3); beam.add(eq);
  const load = new THREE.Group(); beam.add(load);
  let wob = 0, wt = 0;
  world.anim.push((t, dt) => { wt += dt; wob *= Math.exp(-dt * 0.9); beam.rotation.z = Math.sin(wt * 3.2) * wob; });

  const burlap = mat(0xc8a26b, { roughness: 1 }), iron = mat(0x6d6f78, { metalness: 0.5, roughness: 0.45 }), red = mat(0xe0485f, { roughness: 0.35 });
  const sack = (label) => { const g = new THREE.Group();
    const b = mesh(new THREE.SphereGeometry(0.3, 14, 10), burlap); b.scale.set(1, 1.1, 0.9); b.position.y = 0.32; g.add(b);
    const neck = mesh(new THREE.CylinderGeometry(0.09, 0.16, 0.18, 10), burlap); neck.position.y = 0.68; g.add(neck);
    const tie = mesh(new THREE.TorusGeometry(0.1, 0.025, 6, 12), mat(0x7a4a2a)); tie.rotation.x = Math.PI / 2; tie.position.y = 0.66; g.add(tie);
    const l = labelSprite(label, { h: 0.32 }); l.position.set(0, 0.36, 0.34); g.add(l); g.scale.setScalar(S); g.userData.w = 0.66; return g; };
  const weight = (n) => { const g = new THREE.Group();
    const b = mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.42, 6), iron); b.position.y = 0.21; g.add(b);
    const h = mesh(new THREE.TorusGeometry(0.12, 0.04, 6, 12, Math.PI), iron); h.position.y = 0.42; g.add(h);
    const l = labelSprite(String(n), { h: 0.32, bg: '#e9ecf2' }); l.position.set(0, 0.24, 0.38); g.add(l); g.scale.setScalar(S); g.userData.w = 0.72; return g; };
  const bundle = (label, n) => { const g = sack(label); const w = weight(n); w.scale.setScalar(0.75); w.position.y = 0.78; g.add(w); return g; };
  const balloon = (n) => { const g = new THREE.Group();
    const b = mesh(new THREE.SphereGeometry(0.42, 16, 12), red, { cast: false }); b.scale.set(1, 1.15, 1); b.position.y = 2.2; g.add(b);
    const knot = mesh(new THREE.ConeGeometry(0.07, 0.12, 8), red); knot.position.y = 1.7; g.add(knot);
    const str = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.05, 0), new THREE.Vector3(0.08, 0.9, 0), new THREE.Vector3(0, 1.66, 0)]), new THREE.LineBasicMaterial({ color: 0xf3ede2 })); g.add(str);
    const l = labelSprite('−' + n, { h: 0.5, bg: '#ffe4e8' }); l.position.set(0, 2.2, 0.5); g.add(l);
    const ph = Math.random() * 6; g.userData.bob = t => { b.position.x = Math.sin(t * 1.3 + ph) * 0.08; l.position.x = b.position.x; };
    g.userData.w = 0; return g; };

  /* Place items along one side: up to 4 in a row, then stack another row on top. */
  const placeSide = (items, side) => {
    const solid = items.filter(i => i.userData.w > 0), balloons = items.filter(i => i.userData.w === 0);
    const per = 4, gap = 0.74 * S;
    solid.forEach((it, i) => { const row = Math.floor(i / per), col = i % per, inRow = Math.min(per, solid.length - row * per);
      const x0 = side * (0.55 + (HALF - 0.55) / 2) - (inRow - 1) * gap / 2;
      it.position.set(x0 + col * gap, 0.08 + row * 0.62 * S, -0.1 + row * 0.05); load.add(it); });
    balloons.forEach(b => { b.position.set(side * (HALF - 0.35), 0.08, 0.3); load.add(b); });
  };
  const clear = () => { while (load.children.length) { const o = load.children.pop(); o.traverse(n => { if (n.isSprite) { n.material.map.dispose(); n.material.dispose(); } }); } };

  /* Fill the seesaw from a puzzle. `xs` is how an x sack is labelled: 'x', or the answer once solved. */
  function fill(p, xs) {
    clear();
    const L = [], R = [], k = p.a;
    const sacks = (n, lab = xs) => { for (let i = 0; i < n; i++) L.push(sack(lab)); };
    const side = (n, arr) => { if (n > 0) arr.push(weight(n)); else if (n < 0) arr.push(balloon(-n)); };
    switch (p.type) {
      case 'p1': sacks(1); side(p.b, L); break;
      case 'm1': sacks(1); side(-p.b, L); break;
      case 't1': sacks(k); break;
      case 'd1': L.push(sack(`${xs} ÷ ${k}`)); break;
      case 'axpb': sacks(k); side(p.b, L); break;
      case 'axmb': sacks(k); side(-p.b, L); break;
      case 'xdpb': L.push(sack(`${xs} ÷ ${k}`)); side(p.b, L); break;
      case 'xdmb': L.push(sack(`${xs} ÷ ${k}`)); side(-p.b, L); break;
      case 'apar': for (let i = 0; i < k; i++) L.push(bundle(xs, p.b)); break;
      case 'apd': case 'apm': for (let i = 0; i < k; i++) L.push(bundle(xs, p.b)); side(p.type === 'apd' ? p.d : -p.d, L); break;
      case 'vb': sacks(p.a); side(p.b, L); for (let i = 0; i < p.e; i++) R.push(sack(xs)); side(p.d, R); break;
    }
    if (p.type !== 'vb') side(p.c, R);
    placeSide(L, -1); placeSide(R, 1);
    wob = 0.13; wt = 0;
  }
  world.anim.push(t => load.children.forEach(o => o.userData.bob && o.userData.bob(t)));
  // before the puzzle is opened, it holds a little sample: 2x + 1 = 7
  fill({ type: 'axpb', a: 2, b: 1, c: 7 }, 'x');
  world.props.seesaw = { show: p => fill(p, 'x'), solve: p => fill(p, F(p.x)) };
}

/* ---------- the rest of the garden ---------- */
function vegPatch() {
  const x0 = -9.6, x1 = -5.8, z0 = 0.8, z1 = 5.4, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const edge = 0x8a5a32;
  box(x1 - x0, 0.35, 0.2, cx, 0, z0, edge); box(x1 - x0, 0.35, 0.2, cx, 0, z1, edge); box(0.2, 0.35, z1 - z0, x0, 0, cz, edge); box(0.2, 0.35, z1 - z0, x1, 0, cz, edge);
  addCol(cx, cz, x1 - x0, z1 - z0);
  box(x1 - x0 - 0.2, 0.3, z1 - z0 - 0.2, cx, 0, cz, 0x5a3a24, { collide: false });
  const leaf = mat(0x4f9a3e), orange = mat(0xf08a24);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) {
    const x = x0 + 0.6 + i * 0.85, z = z0 + 0.6 + r * 1.1;
    const top = mesh(new THREE.ConeGeometry(0.1, 0.18, 8), orange); top.rotation.x = Math.PI; top.position.set(x, 0.36, z); room.add(top);
    for (let k = 0; k < 3; k++) { const l = mesh(new THREE.ConeGeometry(0.05, 0.5, 5), leaf, { cast: false }); l.position.set(x + (k - 1) * 0.06, 0.62, z); l.rotation.z = (k - 1) * 0.35; room.add(l); }
  }
  // a little sign: "Carrots (NOT for bunnies)"
  box(0.08, 1.2, 0.08, x1 - 0.3, 0, z1 + 0.35, 0x7a4a2a, { collide: false });
  const s = labelSprite('Carrots!', { h: 0.36, bg: '#fff3d6' }); s.position.set(x1 - 0.3, 1.35, z1 + 0.4); room.add(s);
}
function sunflower(x, z, h, face = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); room.add(g);
  const stem = mesh(new THREE.CylinderGeometry(0.07, 0.1, h, 8), mat(0x4f8a3a)); stem.position.y = h / 2; g.add(stem);
  [0.35, 0.6].forEach((f, i) => { const l = mesh(new THREE.SphereGeometry(0.35, 8, 6), mat(0x5aa044)); l.scale.set(1.3, 0.15, 0.6); l.position.set(i ? -0.3 : 0.3, h * f, 0); l.rotation.z = i ? 0.4 : -0.4; g.add(l); });
  const head = new THREE.Group(); head.position.y = h; head.rotation.y = face; head.rotation.x = 0.25; g.add(head);
  const disk = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 20), mat(0x4a3020)); disk.rotation.x = Math.PI / 2; head.add(disk);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, p = mesh(new THREE.SphereGeometry(0.2, 8, 6), mat(0xffc72c)); p.scale.set(0.5, 1.4, 0.2); p.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0); p.rotation.z = a - Math.PI / 2; head.add(p); }
  const ph = Math.random() * 6; world.anim.push(t => { g.rotation.z = Math.sin(t * 0.8 + ph) * 0.03; });
  addCol(x, z, 0.4, 0.4);
}
function fallenHead(x, z) {
  // a sunflower head lying on the ground, packed with seeds: the third puzzle
  const g = new THREE.Group(); g.position.set(x, 0.1, z); g.rotation.x = -Math.PI / 2 + 0.25; room.add(g);
  const disk = mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.18, 26), mat(0x4a3020)); disk.rotation.x = Math.PI / 2; g.add(disk);
  const seedG = new THREE.SphereGeometry(0.07, 6, 4); seedG.scale(0.6, 1, 0.4);
  const seeds = new THREE.InstancedMesh(seedG, mat(0x2f2a27), 120), o = new THREE.Object3D();
  for (let i = 0; i < 120; i++) { const r = 0.85 * Math.sqrt(i / 120), a = i * 2.39996; o.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.1); o.rotation.z = a; o.updateMatrix(); seeds.setMatrixAt(i, o.matrix); }
  g.add(seeds);
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, p = mesh(new THREE.SphereGeometry(0.3, 8, 6), mat(0xf5b81c)); p.scale.set(0.5, 1.4, 0.2); p.position.set(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0); p.rotation.z = a - Math.PI / 2; g.add(p); }
  addCol(x, z, 2.6, 2.2);
}
function birdbath(x, z) {
  const stone = mat(0x9c968c, { roughness: 0.9 });
  cyl(0.22, 0.4, 1.6, x, 0, z, 0x9c968c, { collide: true });
  const bowl = mesh(new THREE.CylinderGeometry(0.85, 0.45, 0.35, 24), stone); bowl.position.set(x, 1.75, z); room.add(bowl);
  const water = mesh(new THREE.CircleGeometry(0.75, 24), new THREE.MeshStandardMaterial({ color: 0x8fd0ee, roughness: 0.05, metalness: 0.2 }), { cast: false }); water.rotation.x = -Math.PI / 2; water.position.set(x, 1.9, z); room.add(water);
  // a little bird hopping on the rim
  const bird = new THREE.Group(); const bm = mat(0x5b86c4);
  const bb = mesh(new THREE.SphereGeometry(0.16, 10, 8), bm); bb.scale.set(1.3, 1, 1); bird.add(bb);
  const bh = mesh(new THREE.SphereGeometry(0.1, 10, 8), bm); bh.position.set(0.17, 0.1, 0); bird.add(bh);
  const beak = mesh(new THREE.ConeGeometry(0.03, 0.08, 6), mat(0xf0a92e)); beak.rotation.z = -Math.PI / 2; beak.position.set(0.3, 0.1, 0); bird.add(beak);
  const belly = mesh(new THREE.SphereGeometry(0.1, 8, 6), mat(0xf3c28a)); belly.position.set(0.06, -0.04, 0); bird.add(belly);
  room.add(bird);
  world.anim.push(t => { const a = t * 0.4; bird.position.set(x + Math.cos(a) * 0.8, 2.05 + Math.abs(Math.sin(t * 6)) * 0.08, z + Math.sin(a) * 0.8); bird.rotation.y = -a - Math.PI / 2; });
}
function gnome(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = 0.6; room.add(g);
  const body = mesh(new THREE.CylinderGeometry(0.25, 0.42, 0.8, 14), mat(0x3f6fb0)); body.position.y = 0.4; g.add(body);
  const face = mesh(new THREE.SphereGeometry(0.22, 12, 10), mat(0xf2c6a4)); face.position.y = 0.95; g.add(face);
  const beard = mesh(new THREE.ConeGeometry(0.24, 0.45, 12), mat(0xf6f2ea)); beard.rotation.x = Math.PI; beard.position.set(0, 0.72, 0.1); g.add(beard);
  const hat = mesh(new THREE.ConeGeometry(0.26, 0.7, 14), mat(0xd9363f)); hat.position.y = 1.4; g.add(hat);
  const nose = mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0xe89a8a)); nose.position.set(0, 0.95, 0.22); g.add(nose);
  addCol(x, z, 0.9, 0.9);
}
function butterflies() {
  const cols = [0xffa0c8, 0xffd34d, 0x9fd0ff];
  cols.forEach((c, i) => {
    const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.6 });
    const wl = new THREE.Mesh(new THREE.CircleGeometry(0.16, 10), m), wr = wl.clone(); wl.position.x = -0.13; wr.position.x = 0.13;
    const pl = new THREE.Group(), pr = new THREE.Group(); pl.add(wl); pr.add(wr); g.add(pl, pr); room.add(g);
    const cx = [-2, 6, -6][i], cz = [1, 0, -3][i], ph = i * 2;
    world.anim.push(t => { const a = t * 0.35 + ph; g.position.set(cx + Math.cos(a) * 3, 2.4 + Math.sin(t * 1.7 + ph) * 0.6, cz + Math.sin(a * 1.3) * 2);
      g.rotation.y = -a; const f = Math.sin(t * 14 + ph) * 0.9; pl.rotation.y = f; pr.rotation.y = -f; g.rotation.x = -1.2; });
  });
}
function snail(z) {
  // a very slow snail crossing the front of the garden (it never blocks anyone)
  const g = new THREE.Group(); room.add(g);
  const shell = mesh(new THREE.TorusGeometry(0.12, 0.08, 8, 14), mat(0xc98a4a)); shell.position.y = 0.2; g.add(shell);
  const foot = mesh(new THREE.SphereGeometry(0.1, 8, 6), mat(0xb8b090)); foot.scale.set(2.6, 0.6, 0.9); foot.position.y = 0.06; g.add(foot);
  world.anim.push(t => { g.position.set(-8 + ((t * 0.08) % 17), 0, z); });
}

export function buildGarden(R) {
  skyOverFence(3.4);
  seesaw();
  vegPatch();
  sunflower(8.2, -7.2, 4.6, -0.3); sunflower(9.6, -6.6, 5.4, -0.5); sunflower(-10.2, -6.6, 4.8, 0.7); sunflower(-10.3, -1.0, 4.2, 1.1);
  fallenHead(8.4, -4.4);
  birdbath(5.0, -6.9);
  gnome(-9.6, 6.8);
  // watering can and flower pots, tucked against the fence
  const can = mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.8, 16), mat(0x5f9272, { metalness: 0.3, roughness: 0.5 })); can.position.set(-3.4, 0.4, -7.2); room.add(can);
  const sp = mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.9, 8), mat(0x5f9272, { metalness: 0.3, roughness: 0.5 })); sp.rotation.z = -0.9; sp.position.set(-2.85, 0.75, -7.2); room.add(sp); addCol(-3.4, -7.2, 1.0, 1.0);
  [[-8.6, -7.3, 0xd9536f], [-7.8, -7.3, 0xffd34d], [-1.6, -7.4, 0xb98cf0]].forEach(([x, z, c]) => {
    cyl(0.32, 0.24, 0.55, x, 0, z, 0xc0643a, { collide: true });
    for (let i = 0; i < 5; i++) { const f = mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(c)); f.position.set(x + Math.cos(i * 1.3) * 0.2, 0.75 + (i % 2) * 0.12, z + Math.sin(i * 1.3) * 0.2); room.add(f); } });
  // stepping stones from the cat flap
  [[0, 6.6], [0.8, 5.2], [0.2, 3.7]].forEach(([x, z]) => { const s = mesh(new THREE.CircleGeometry(0.55, 14), mat(0xb5aea2), { cast: false }); s.rotation.x = -Math.PI / 2; s.position.set(x, 0.015, z); room.add(s); });
  butterflies();
  snail(7.4);
  makeDoor(R.door);
}
