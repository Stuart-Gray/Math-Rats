/* Velma and Louise, sculpted from their photos: chocolate brown with shell fur, rosy cupped ears,
   fawn muzzle, pink nose, glossy black eyes, long whiskers and thick scaly tails.
   Louise is lighter with a broad white belly; Velma has a thin white chest stripe. */
import { THREE } from '../lib/three.js';
import { scene, mesh, W, D } from '../rooms/world.js';

/* Rats, take two: a sculpted body and a separate head (so she can look around and sniff),
   both covered in shell fur: a stack of see-through layers, each a little further out, that
   draws soft, combed-back hair. Phones get fewer layers. */
const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const SHELLS = PHONE ? 6 : 10;
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
// under-fur: fine streaks running along the body (texture x = along the rat)
const UNDER = canvasTex(256, 256, (g) => {
  g.fillStyle = '#d8d2cc'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, len = 5 + Math.random() * 10, light = Math.random() < 0.45;
    g.strokeStyle = light ? `rgba(255,248,240,${0.15 + Math.random() * 0.25})` : `rgba(20,10,5,${0.12 + Math.random() * 0.2})`;
    g.lineWidth = 0.6 + Math.random(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (Math.random() - 0.5) * 2); g.stroke();
  }
});
// hair tips: soft dots with see-through gaps. Each shell layer keeps only the brighter centres,
// so hairs thin out towards their tips.
const STRANDS = canvasTex(256, 256, (g) => {
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 1.4 + Math.random() * 1.6, a = 0.55 + Math.random() * 0.45;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
      if (x + ox < -4 || x + ox > 260 || y + oy < -4 || y + oy > 260) continue;
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
});
function texFrom(canvas, rx, ry, srgb) {
  const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  if (srgb) t.encoding = THREE.sRGBEncoding; return t;
}
function tailTexture(){
  const c=document.createElement('canvas'); c.width=64; c.height=512; const g=c.getContext('2d');
  g.fillStyle='#ffffff'; g.fillRect(0,0,64,512);
  for(let y=0;y<512;y+=7){ g.fillStyle='rgba(90,50,40,0.35)'; g.fillRect(0,y,64,1.5);
    for(let x=0;x<64;x+=8){ g.fillStyle='rgba(90,50,40,0.18)'; g.fillRect(x+((y/7)%2)*4,y,1,7); } }
  g.fillStyle='rgba(70,40,30,0.35)'; g.fillRect(0,0,24,512); // darker top stripe
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(1,6); t.encoding=THREE.sRGBEncoding; return t;
}
const TAILTEX=tailTexture();

/* A smooth, closed shape swept along z. Keys are [t, half-width, height above the centre line,
   depth below it, centre-line height]; both ends are rounded caps. paint(colour, t, dx, dy)
   colours each vertex (dy = +1 on top, -1 underneath). */
function sample(K, t) {
  let i = 1; while (i < K.length - 1 && t > K[i][0]) i++;
  const a = K[i - 1], b = K[i]; let u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); u = u * u * (3 - 2 * u);
  return a.map((v, j) => v + (b[j] - v) * u);
}
function sculpt(K, z0, z1, capA, capB, nu, nv, paint) {
  const pos = [], col = [], uv = [], idx = [], c = new THREE.Color(), L = z1 - z0;
  for (let i = 0; i <= nu; i++) {
    const t = (1 - Math.cos(Math.PI * i / nu)) / 2, [, w, ht, hb, cy] = sample(K, t);
    let k = 1;
    if (t < capA) { const q = 1 - t / capA; k = Math.sqrt(Math.max(0, 1 - q * q)); }
    if (t > 1 - capB) { const q = 1 - (1 - t) / capB; k = Math.sqrt(Math.max(0, 1 - q * q)); }
    for (let j = 0; j <= nv; j++) {
      const a = j / nv * Math.PI * 2, dx = Math.sin(a), dy = Math.cos(a);
      pos.push(dx * w * k, cy + dy * (dy > 0 ? ht : hb) * k, z0 + L * t);
      paint(c, t, dx, dy); col.push(c.r, c.g, c.b); uv.push(t * L, j / nv);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  // smooth the seam along the top and point the two tips straight out
  const n = geo.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i <= nu; i++) {
    const a = i * (nv + 1), b = a + nv;
    v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
    if (i === 0 || i === nu) for (let j = 0; j <= nv; j++) n.setXYZ(a + j, 0, 0, i ? 1 : -1);
  }
  return geo;
}
/* Shell fur: copies of the skin pushed out along the normals and combed back towards the tail.
   Outer layers are lighter, which gives the soft glossy rim real fur has. */
function addFur(parent, geo, len, rep, circ) {
  const map = texFrom(STRANDS, rep, rep * circ, false);
  const base = geo.attributes.position, nrm = geo.attributes.normal;
  for (let i = 1; i <= SHELLS; i++) {
    const f = i / SHELLS, comb = f * f * len * 0.9, p = new Float32Array(base.count * 3);
    for (let k = 0; k < base.count; k++) {
      p[k * 3] = base.getX(k) + nrm.getX(k) * len * f;
      p[k * 3 + 1] = base.getY(k) + nrm.getY(k) * len * f - comb * 0.3;
      p[k * 3 + 2] = base.getZ(k) + nrm.getZ(k) * len * f - comb;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    sg.setAttribute('normal', nrm); sg.setAttribute('color', geo.attributes.color); sg.setAttribute('uv', geo.attributes.uv); sg.setIndex(geo.index);
    const shade = 0.7 + 0.45 * f;
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, map, alphaTest: 0.12 + 0.75 * f, color: new THREE.Color(shade, shade, shade) });
    parent.add(mesh(sg, m, { cast: false }));
  }
}

export function makeRat(isLouise){
  const g=new THREE.Group(), body=new THREE.Group(); g.add(body);
  // chocolate brown, darker along the back; Louise a touch lighter
  const base=new THREE.Color(isLouise?0x46291e:0x372017), dark=base.clone().multiplyScalar(0.6);
  const fawn=new THREE.Color(isLouise?0x8a6552:0x7d5a48), white=new THREE.Color(0xf1eae2), pinkN=new THREE.Color(0xbf7c78);
  const furCol=(c,dy)=>{ c.copy(base); if(dy>0.2) c.lerp(dark,(dy-0.2)*0.8); };
  // body: round rump and haunches, a deep belly, narrowing to the shoulders and neck
  const BODY=[[0,.30,.30,.25,.35],[.15,.43,.40,.30,.38],[.35,.45,.43,.31,.40],[.6,.40,.40,.29,.41],[.8,.29,.30,.24,.42],[1,.2,.21,.18,.45]];
  const bodyGeo=sculpt(BODY,-1.0,0.55,0.14,0.12,56,36,(c,t,dx,dy)=>{
    furCol(c,dy);
    if(isLouise){ // a broad white belly that curves up her sides
      const edge=-0.3+0.1*Math.sin(t*23)+0.06*Math.sin(Math.atan2(dx,dy)*5);
      if(t>0.1&&t<0.95&&dy<edge) c.copy(white); else if(t>0.1&&t<0.95&&dy<edge+0.12) c.lerp(white,0.45);
    } else if(t>0.6&&dy<-0.8+0.05*Math.sin(t*40)&&Math.abs(dx)<0.35) c.copy(white); // Velma: a thin chest stripe
  });
  const skin=new THREE.MeshStandardMaterial({vertexColors:true,map:texFrom(UNDER,4,3,true),roughness:0.8,color:0xb8b8b8});
  body.add(mesh(bodyGeo,skin)); addFur(body,bodyGeo,0.05,7,2.4);
  // head: pivots at the neck so she can turn, look up and sniff
  const head=new THREE.Group(); head.position.set(0,0.44,0.42); body.add(head);
  const HEAD=[[0,.24,.23,.19,0],[.3,.24,.22,.18,.01],[.5,.2,.18,.15,0],[.72,.135,.12,.1,-.03],[.9,.08,.075,.065,-.05],[1,.055,.055,.045,-.06]];
  const headGeo=sculpt(HEAD,-0.15,0.6,0.2,0.12,40,28,(c,t,dx,dy)=>{
    furCol(c,dy);
    if(t>0.55){ const k=Math.min(1,(t-0.55)/0.3); c.lerp(fawn,k*(dy<0.3?0.8:0.4)); } // fawn muzzle
    if(isLouise&&dy<-0.55&&t<0.6) c.lerp(white,0.6);
  });
  head.add(mesh(headGeo,skin)); addFur(head,headGeo,0.028,7,1.3);
  const nose=mesh(new THREE.SphereGeometry(0.03,12,8),new THREE.MeshStandardMaterial({color:pinkN,roughness:0.4})); nose.scale.set(1.15,0.8,0.8); nose.position.set(0,-0.045,0.6); head.add(nose);
  // ears: rosy, rounded and cupped, set back on the head and facing forward and out
  const earOut=new THREE.MeshStandardMaterial({color:0xa8655f,roughness:0.6,side:THREE.DoubleSide,emissive:0x3a1210,emissiveIntensity:0.25});
  const earIn=new THREE.MeshStandardMaterial({color:0xbd7d76,roughness:0.65,side:THREE.DoubleSide,emissive:0x2a0c0a,emissiveIntensity:0.2});
  const cup=(r,depth,m)=>{ const geo=new THREE.SphereGeometry(r,20,12,0,Math.PI*2,0,Math.PI*0.5); geo.scale(1,depth,1.12); geo.rotateX(-Math.PI/2); return mesh(geo,m,{cast:false}); };
  const ears=[], eyes=[];
  [-1,1].forEach(s=>{
    const earPivot=new THREE.Group(); earPivot.position.set(0.13*s,0.14,-0.01); head.add(earPivot);
    const ear=new THREE.Group(); ear.rotation.set(-0.15,0.75*s,-0.35*s); earPivot.add(ear);
    const outer=cup(0.13,0.42,earOut); outer.position.y=0.1; ear.add(outer);
    const inner=cup(0.105,0.3,earIn); inner.position.set(0,0.1,0.012); ear.add(inner);
    ears.push(earPivot);
    // eyes: big, glossy and black, on the sides of the head
    const eye=mesh(new THREE.SphereGeometry(0.055,16,12),new THREE.MeshStandardMaterial({color:0x050304,roughness:0.05,metalness:0.2}),{cast:false});
    eye.position.set(0.172*s,0.085,0.2); head.add(eye);
    const lid=mesh(new THREE.TorusGeometry(0.056,0.01,6,20),new THREE.MeshStandardMaterial({color:base.clone().lerp(fawn,0.25),roughness:0.8}),{cast:false});
    lid.position.copy(eye.position); lid.rotation.y=Math.PI/2-0.45*s; head.add(lid);
    const shine=new THREE.Mesh(new THREE.SphereGeometry(0.01,8,6),new THREE.MeshBasicMaterial({color:0xffffff})); shine.position.set(0.2*s,0.108,0.228); head.add(shine);
    eyes.push({eye,shine});
  });
  // legs: short furry limbs tucked under the body, ending in small pink paws.
  // Each leg swings from a hip/shoulder pivot (see animateRat).
  const legMat=new THREE.MeshStandardMaterial({color:base.clone().lerp(fawn,0.25).lerp(white,isLouise?0.12:0.03),map:texFrom(UNDER,1,1,true),roughness:0.85});
  const pawMat=new THREE.MeshStandardMaterial({color:0xd0938c,roughness:0.6});
  const legs=[];
  // [side x, pivot height, pivot z, floor x, front?, phase]: a scampering half-bound, the
  // front paws one after the other and the hind feet pushing off almost together
  [[0.16,0.25,0.30,0.2,true,0],[0.16,0.25,0.30,0.2,true,0.9],[0.25,0.23,-0.5,0.27,false,Math.PI],[0.25,0.23,-0.5,0.27,false,Math.PI+0.35]]
  .forEach(([hx,hy,hz,fx,front,phase],n)=>{ const s=n%2?1:-1;
    const leg=new THREE.Group(); leg.position.set(hx*s,hy,hz); g.add(leg);
    const len=hy-0.04;
    if(!front){ const thigh=mesh(new THREE.SphereGeometry(0.13,14,10),legMat); thigh.scale.set(0.8,1,1.2); thigh.position.set(0,-0.05,0.02); leg.add(thigh); }
    const limb=mesh(new THREE.CylinderGeometry(front?0.05:0.06,0.028,len,8),legMat);
    limb.position.set((fx-hx)*s*0.5,-len/2,front?0.02:-0.03); limb.rotation.z=(fx-hx)*s*1.6; leg.add(limb);
    const paw=new THREE.Group(); paw.position.set((fx-hx)*s,-len,front?0.04:0.0); leg.add(paw);
    const palm=mesh(new THREE.SphereGeometry(0.048,12,8),pawMat); palm.scale.set(1,0.45,front?1.25:2.0); palm.position.z=front?0.025:0.05; paw.add(palm);
    const nToes=front?4:5;
    for(let f=0;f<nToes;f++){ const sp=(f-(nToes-1)/2);
      const toe=mesh(new THREE.CylinderGeometry(0.01,0.008,front?0.045:0.06,5),pawMat,{cast:false}); toe.rotation.x=Math.PI/2; toe.rotation.z=sp*0.28;
      toe.position.set(sp*0.022,-0.004,(front?0.07:0.12)+Math.cos(sp*0.6)*0.01); paw.add(toe);
      const tip=mesh(new THREE.SphereGeometry(0.01,6,5),pawMat,{cast:false}); tip.position.set(sp*0.022+Math.sin(sp*0.28)*0.025,-0.004,toe.position.z+0.025); paw.add(tip); }
    legs.push({leg,paw,len,front,phase});
  });
  // whiskers: long, fine, drooping. Each side hangs from a pivot on the muzzle so it can twitch.
  const whiskMat=new THREE.LineBasicMaterial({color:0xe8e0d8,transparent:true,opacity:0.45}), whiskers=[];
  [-1,1].forEach(s=>{ const wp=[], pv=new THREE.Vector3(0.05*s,-0.06,0.53);
    for(let k=0;k<7;k++){ const ox=0.05*s, oy=-0.07+(k%3)*0.016, oz=0.53-(k%4)*0.022;
    const ang=-0.35+k*0.12, L=0.42+Math.random()*0.22;
    const mx=ox+Math.cos(ang)*L*0.5*s, mz=oz+Math.sin(ang)*L*0.5+0.1, my=oy+0.02;
    const ex=ox+Math.cos(ang)*L*s, ez=oz+Math.sin(ang)*L+0.12, ey=oy-0.07-k*0.008;
    wp.push(new THREE.Vector3(ox,oy,oz),new THREE.Vector3(mx,my,mz),new THREE.Vector3(mx,my,mz),new THREE.Vector3(ex,ey,ez)); }
    const side=new THREE.Group(); side.position.copy(pv); head.add(side);
    side.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wp.map(p=>p.sub(pv))),whiskMat));
    whiskers.push({g:side,s}); });
  // tail: thick and furry-brown at the base, tapering, pink and scaly
  const tail=new THREE.Group(); tail.position.set(0,0.31,-0.92); g.add(tail);
  const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(0,-0.17,-0.45),new THREE.Vector3(0.12,-0.26,-1.0),new THREE.Vector3(0.45,-0.28,-1.55),new THREE.Vector3(0.95,-0.28,-1.85)]);
  const tg=new THREE.TubeGeometry(curve,48,1,8,false); const tp=tg.attributes.position, tcol=[], tc=new THREE.Color(), pinkT=new THREE.Color(0xb98a80);
  for(let i=0;i<=48;i++){ const c=curve.getPointAt(i/48), r=0.09*(1-i/48)+0.012;
    tc.copy(base).lerp(pinkT,Math.min(1,i/7));
    for(let j=0;j<=8;j++){ const idx=i*9+j; const v=new THREE.Vector3().fromBufferAttribute(tp,idx).sub(c).multiplyScalar(r).add(c); tp.setXYZ(idx,v.x,v.y,v.z); tcol.push(tc.r,tc.g,tc.b); } }
  tg.setAttribute('color',new THREE.Float32BufferAttribute(tcol,3)); tg.computeVertexNormals();
  tail.add(mesh(tg,new THREE.MeshStandardMaterial({vertexColors:true,map:TAILTEX,roughness:0.55})));
  const tailPts=[]; for(let k=1;k<=10;k++) tailPts.push(curve.getPointAt(k/10)); // checked against the walls each frame
  g.scale.setScalar(1.1);
  scene.add(g);
  const idle={blinkIn:1+Math.random()*3,blink:-1,ear:[{in:2+Math.random()*4,t:-1},{in:3+Math.random()*4,t:-1}],whisk:-1,whiskIn:1+Math.random()*2,breath:Math.random()*6,
    look:{in:1+Math.random()*2,yaw:0,pitch:0,ty:0,tp:0},sniff:0,sniffIn:Math.random()*2};
  return {g,body,head,nose,tail,tailPts,tailBend:0,legs,ears,eyes,whiskers,idle,heading:0,moving:0,stride:0};
}

/* Walk cycle: a quick rat scamper. Front paws step one after the other and the hind feet
   push off almost together, so the spine stretches and bunches and the body rocks nose-down,
   then rump-down. The head stays steadier than the body, the way a real rat's does. */
export function animateRat(r, dt, t, i) {
  const m = r.moving;
  r.stride += dt * (8 + 14 * m);
  const ph = r.stride;
  r.body.position.y = Math.abs(Math.sin(ph)) * 0.04 * m - 0.02 * m;    // bob, and crouch a little lower when running
  r.body.rotation.x = Math.sin(ph + 1.2) * 0.06 * m;                    // rock nose-down / rump-down
  r.body.position.z = Math.sin(ph) * 0.025 * m;
  r.stretch = 1 + Math.sin(ph) * 0.045 * m;                             // the spine stretches and bunches
  keepTailInside(r, Math.sin(t * (m > 0.2 ? 9 : 2.2) + i) * (0.22 + 0.15 * m), dt);
  for (const L of r.legs) {
    const p = ph + L.phase, sw = Math.sin(p), lift = Math.max(0, -Math.cos(p)); // +x rotation swings the paw back, so it moves forward while cos < 0
    const amp = (L.front ? 0.55 : 0.6) * m;
    L.leg.rotation.x = sw * amp;                       // swing forward and back
    L.leg.position.y = L.len + 0.04 + lift * 0.05 * m; // lift the paw on the way forward
    L.paw.rotation.x = -sw * amp - lift * 0.35 * m;    // keep the paw flat, toes up as it lifts
  }
  idleLife(r, dt, 1 - m);
}

/* Keep the tail inside the room: when she stands with her back to a wall, the tail swings
   round to lie along her side (and curls up a little in a tight corner) instead of poking
   through the wall. The tail pivots at its base, so we test points along it at a few angles. */
const WALL_GAP = 0.15, SWING = [], MAX_SWING = 2.5;
for (let a = 0.1; a <= MAX_SWING + 1e-6; a += 0.1) SWING.push(a);
function tailInside(r, yaw, curl) {
  const g = r.g, sc = g.scale.x, h = g.rotation.y, ch = Math.cos(h), sh = Math.sin(h), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const bx = r.tail.position.x, bz = r.tail.position.z, lx = W / 2 - WALL_GAP, lz = D / 2 - WALL_GAP;
  for (const p of r.tailPts) {
    const px = p.x * curl, pz = p.z * curl;
    const tx = bx + px * cy + pz * sy, tz = bz - px * sy + pz * cy;   // tail space -> rat space
    const x = g.position.x + (tx * ch + tz * sh) * sc, z = g.position.z + (-tx * sh + tz * ch) * sc; // rat -> world
    if (x < -lx || x > lx || z < -lz || z > lz) return false;
  }
  return true;
}
function keepTailInside(r, sway, dt) {
  const p = r.g.position, inRoom = Math.abs(p.x) < W / 2 && Math.abs(p.z) < D / 2; // not while slipping through a mouse hole
  let want = 0, curl = 1;
  if (inRoom && !tailInside(r, sway, 1)) {
    want = null;
    for (curl = 1; curl >= 0.4 && want == null; curl -= 0.15) {
      for (const a of SWING) {
        // try the side she is already swinging to first, so the tail doesn't flip back and forth
        const first = r.tailBend >= 0 ? a : -a;
        if (tailInside(r, sway + first, curl)) { want = first; break; }
        if (tailInside(r, sway - first, curl)) { want = -first; break; }
      }
    }
    if (want == null) { want = r.tailBend; curl = 0.4; } else curl += 0.15;
  }
  // ease towards the new bend, but never let the eased tail cross the wall
  const eased = r.tailBend + (want - r.tailBend) * Math.min(1, dt * 10);
  r.tailBend = inRoom && !tailInside(r, sway + eased, curl) ? want : eased;
  r.tailCurl = (r.tailCurl ?? 1) + (curl - (r.tailCurl ?? 1)) * Math.min(1, dt * 10);
  if (curl < r.tailCurl) r.tailCurl = curl;
  r.tail.rotation.y = sway + r.tailBend;
  r.tail.scale.set(r.tailCurl, 1, r.tailCurl);
}

/* Little signs of life: blinks, ear flicks, whisker twitches and slow breathing.
   Breathing and the twitches fade out while she runs (still = 1 standing, 0 running). */
const rnd = (a, b) => a + Math.random() * (b - a);
function idleLife(r, dt, still) {
  const s = r.idle;
  // breathing: a slow, gentle swell of the ribs, about 40 breaths a minute when resting
  s.breath += dt * (4.2 + 3 * (1 - still));
  const b = Math.sin(s.breath);
  const st = r.stretch || 1;
  r.body.scale.set((1 + b * 0.014 * still) / Math.sqrt(st), (1 + b * 0.02 * still) / Math.sqrt(st), (1 - b * 0.004 * still) * st);
  r.body.position.y += b * 0.006 * still;
  // blinks: every 2 to 6 seconds, sometimes a double blink
  s.blinkIn -= dt;
  if (s.blinkIn <= 0 && s.blink < 0) { s.blink = 0; s.blinkIn = Math.random() < 0.2 ? 0.35 : rnd(2, 6); }
  let lid = 1;
  if (s.blink >= 0) { s.blink += dt; const k = s.blink / 0.16; lid = k >= 1 ? 1 : Math.abs(1 - 2 * k); if (k >= 1) s.blink = -1; }
  for (const e of r.eyes) { e.eye.scale.y = Math.max(0.1, lid); e.shine.visible = lid > 0.5; }
  // ear flicks: one ear at a time, a quick twitch back and forth
  r.ears.forEach((ear, k) => {
    const E = s.ear[k]; E.in -= dt * (0.4 + still);
    if (E.in <= 0 && E.t < 0) { E.t = 0; E.in = rnd(2.5, 7); }
    let a = 0;
    if (E.t >= 0) { E.t += dt; const k2 = E.t / 0.35; a = k2 >= 1 ? 0 : Math.sin(k2 * Math.PI * 2) * (1 - k2) * 0.4; if (k2 >= 1) E.t = -1; }
    ear.rotation.z = a * (k ? -1 : 1); ear.rotation.x = -Math.abs(a) * 0.4;
  });
  // whiskers: a fast little sniff-and-whisk every second or two, plus a slow drift
  s.whiskIn -= dt;
  if (s.whiskIn <= 0 && s.whisk < 0) { s.whisk = 0; s.whiskIn = rnd(0.8, 3); }
  let w = 0;
  if (s.whisk >= 0) { s.whisk += dt; const k = s.whisk / 0.5; w = k >= 1 ? 0 : Math.sin(k * Math.PI * 4) * (1 - k) * 0.16; if (k >= 1) s.whisk = -1; }
  // looking around: every few seconds she turns her head to something new (running: eyes front)
  const L = s.look; L.in -= dt;
  if (L.in <= 0) { L.in = rnd(1.2, 4); const big = Math.random() < 0.3; L.ty = rnd(-1, 1) * (big ? 0.7 : 0.35); L.tp = rnd(-0.25, big ? 0.15 : 0.1); }
  const ty = L.ty * still, tp = L.tp * still + 0.08 * (1 - still);
  L.yaw += (ty - L.yaw) * Math.min(1, dt * 5); L.pitch += (tp - L.pitch) * Math.min(1, dt * 5);
  // sniffing: quick little nods with a wiggling nose
  s.sniffIn -= dt;
  if (s.sniffIn <= 0 && s.sniff <= 0) { s.sniff = rnd(0.6, 1.4); s.sniffIn = rnd(1.5, 5); }
  let sn = 0;
  if (s.sniff > 0) { s.sniff -= dt; sn = Math.sin(s.sniff * 38) * 0.5 + 0.5; }
  r.head.rotation.set(L.pitch - r.body.rotation.x * 0.7 + sn * 0.035 * still, L.yaw, L.yaw * -0.15);
  r.nose.scale.set(1.15 + sn * 0.12, 0.8 - sn * 0.08, 0.8 + sn * 0.1);
  if (sn) w += sn * 0.05;
  for (const wh of r.whiskers) { wh.g.rotation.y = -wh.s * (w + Math.sin(s.breath * 0.5) * 0.03) * (0.4 + 0.6 * still); wh.g.rotation.x = w * 0.4; }
}
