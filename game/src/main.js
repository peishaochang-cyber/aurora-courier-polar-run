// main.js — Aurora Courier: Polar Night Run.
// A chase-view ski-plane over a procedural polar valley: aurora sky,
// frozen lake, pine forest, lantern village, lighthouse, and eight
// lantern rings to thread before landing home on the ice-strip.
// Canvas 2D only, no assets, no network. ?shot=1..4 freeze the four
// screenshot scenes (title, lighthouse bank, final approach, delivered).

import { RINGS, PINES, CABINS, LIGHTHOUSE, STRIP_LIGHTS, RUNWAY,
         groundHeight, isLake, onRunway, hash } from './world.js';
import { newPlane, stepPlane, drawPlane, clamp } from './plane.js';

const cv = document.getElementById('sky');
const ctx = cv.getContext('2d');
const W = cv.width, H = cv.height;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const game = {
  state: 'title', plane: newPlane(), ring: 0, score: 0, time: 0,
  message: '', messageT: 0, best: 0, muted: false, started: false,
};
const keys = {};
let mouse = null, audio = null;

addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))
    e.preventDefault();
  if (e.code === 'Enter' && game.state === 'title') startRun();
  if (e.code === 'KeyR' && game.state !== 'title') startRun();
  if (e.code === 'KeyM') game.muted = !game.muted;
  ensureAudio();
});
addEventListener('keyup', e => { keys[e.code] = false; });
cv.addEventListener('pointermove', e => {
  const r = cv.getBoundingClientRect();
  mouse = { x: (e.clientX - r.left) / r.width * 2 - 1,
            y: (e.clientY - r.top) / r.height * 2 - 1 };
});
cv.addEventListener('pointerdown', () => {
  ensureAudio();
  if (game.state === 'title') startRun();
});

function startRun() {
  game.plane = newPlane();
  game.ring = 0; game.score = 0; game.time = 0;
  game.state = 'fly'; game.started = true;
  say('Throttle up (Shift), then pull up (S / ↓) to lift off');
}

function say(text) { game.message = text; game.messageT = 4.5; }

function readInput() {
  let pitch = 0, bank = 0, throttle = 0;
  if (keys.KeyW || keys.ArrowUp) pitch -= 1;      // push nose down
  if (keys.KeyS || keys.ArrowDown) pitch += 1;    // pull nose up
  if (keys.KeyA || keys.ArrowLeft) bank -= 1;
  if (keys.KeyD || keys.ArrowRight) bank += 1;
  if (keys.ShiftLeft || keys.ShiftRight) throttle += 1;
  if (keys.ControlLeft || keys.ControlRight) throttle -= 1;
  if (keys.Space) throttle -= 2;
  if (mouse && pitch === 0 && bank === 0) {
    bank = clamp(mouse.x * 1.6, -1, 1);
    pitch = clamp(mouse.y * 1.4, -1, 1);
    if (Math.abs(bank) < 0.08) bank = 0;
    if (Math.abs(pitch) < 0.08) pitch = 0;
  }
  return { pitch, bank, throttle };
}

// ---- camera -------------------------------------------------------------
function camera() {
  const p = game.plane;
  const back = 58, up = 19;
  return {
    x: p.x - Math.sin(p.heading) * back,
    y: p.y + up - p.pitch * 26,
    z: p.z - Math.cos(p.heading) * back,
    heading: p.heading,
    pitch: p.pitch * 0.42 - 0.055,
  };
}

function project(cam, x, y, z) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const sh = Math.sin(cam.heading), ch = Math.cos(cam.heading);
  const cx = dx * ch - dz * sh;
  const cz = dx * sh + dz * ch;
  const sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch);
  const cy = dy * cp - cz * sp;
  const zz = dy * sp + cz * cp;
  if (zz < 8) return null;
  const f = H * 1.02;
  return { x: W / 2 + cx / zz * f, y: H * 0.52 - cy / zz * f, z: zz, f };
}

// ---- sky ----------------------------------------------------------------
function drawSky(cam, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  g.addColorStop(0, '#03081f'); g.addColorStop(0.45, '#0a1d44');
  g.addColorStop(0.78, '#173d63'); g.addColorStop(1, '#2a5a78');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // Stars, parallaxed by heading.
  for (let i = 0; i < 240; i++) {
    const sx = ((hash(i, 21) * 1.6 - cam.heading / (Math.PI * 2)) % 1 + 1) % 1;
    const sy = hash(i, 22) * 0.52;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + i));
    ctx.fillStyle = `rgba(230,242,255,${(0.25 + hash(i, 23) * 0.65) * tw})`;
    const r = hash(i, 24) > 0.92 ? 2.1 : 1.2;
    ctx.fillRect(sx * W, sy * H, r, r);
  }

  // Moon with halo, fixed in the north-east sky.
  let moonA = 0.58 - cam.heading;
  while (moonA > Math.PI) moonA -= Math.PI * 2;
  while (moonA < -Math.PI) moonA += Math.PI * 2;
  if (Math.abs(moonA) < 1.1) {
    const mx = W / 2 + Math.tan(moonA) * H * 1.02, my = H * 0.205;
    const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 120);
    halo.addColorStop(0, 'rgba(210,230,255,0.5)');
    halo.addColorStop(1, 'rgba(210,230,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(mx, my, 120, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eef4ff';
    ctx.beginPath(); ctx.arc(mx, my, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(170,190,220,0.5)';
    ctx.beginPath(); ctx.arc(mx - 8, my - 5, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 9, my + 9, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  // Aurora: three flowing ribbons, green to teal to violet.
  const bands = [
    { y: 0.09, amp: 46, col: '80,255,170', a: 0.27, sp: 0.55 },
    { y: 0.16, amp: 58, col: '60,230,220', a: 0.20, sp: 0.42 },
    { y: 0.24, amp: 42, col: '150,110,255', a: 0.12, sp: 0.33 },
  ];
  for (const b of bands) {
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 26) {
      const ph = x * 0.004 + t * b.sp + cam.heading * 2.2;
      const y = H * b.y + Math.sin(ph) * b.amp +
                Math.sin(ph * 2.7 + 1.3) * b.amp * 0.36;
      if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = W + 40; x >= -40; x -= 26) {
      const ph = x * 0.004 + t * b.sp + cam.heading * 2.2;
      const y = H * b.y + Math.sin(ph) * b.amp +
                Math.sin(ph * 2.7 + 1.3) * b.amp * 0.36 + 96;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const ag = ctx.createLinearGradient(0, H * b.y - 60, 0, H * b.y + 150);
    ag.addColorStop(0, `rgba(${b.col},0)`);
    ag.addColorStop(0.35, `rgba(${b.col},${b.a})`);
    ag.addColorStop(1, `rgba(${b.col},0)`);
    ctx.fillStyle = ag; ctx.fill();
  }
}

// ---- terrain ------------------------------------------------------------
function terrainColor(x, z, h, slope, dist) {
  let r, g, b;
  if (onRunway(x, z)) { r = 52; g = 74; b = 102; }
  else if (isLake(x, z)) { r = 38; g = 104; b = 152; }
  else {
    // Continuous snow shading by height, with a whisper of per-quad
    // variation and a teal forest tint in the low hollows — no blocks.
    const t = clamp(h / 340, 0, 1);
    r = 158 + 44 * t; g = 186 + 34 * t; b = 220 + 20 * t;
    const hollow = clamp(1 - h / 70, 0, 1) *
      (0.5 + 0.5 * Math.sin(x * 0.0035 + 2.0) * Math.cos(z * 0.003));
    r -= 34 * hollow; g -= 16 * hollow; b -= 6 * hollow;
    const grain = (hash(Math.floor(x / 56), Math.floor(z / 56)) - 0.5) * 9;
    r += grain; g += grain; b += grain;
  }
  const shade = clamp(1 - slope * 0.85, 0.48, 1.14);
  const fog = clamp(dist / 2400, 0, 0.82);
  r = r * shade * (1 - fog) + 22 * fog;
  g = g * shade * (1 - fog) + 42 * fog;
  b = b * shade * (1 - fog) + 77 * fog;
  return `rgb(${r|0},${g|0},${b|0})`;
}

function drawTerrain(cam) {
  const step = 56, R = 2050;
  const cx = Math.round(cam.x / step) * step;
  const cz = Math.round(cam.z / step) * step;
  const quads = [];
  for (let gx = cx - R; gx < cx + R; gx += step) {
    for (let gz = cz - R; gz < cz + R; gz += step) {
      const mx = gx + step / 2, mz = gz + step / 2;
      if (Math.hypot(mx - cam.x, mz - cam.z) > R) continue;
      const pts = [[gx, gz], [gx + step, gz],
                   [gx + step, gz + step], [gx, gz + step]];
      const hs = pts.map(([x, z]) => groundHeight(x, z));
      const proj = pts.map(([x, z], i) => project(cam, x, hs[i], z));
      if (proj.some(q => !q)) continue;
      const dist = proj.reduce((a, q) => a + q.z, 0) / 4;
      const slope = (Math.max(...hs) - Math.min(...hs)) / step;
      quads.push({ proj, dist, mx, mz,
                   h: hs.reduce((a, v) => a + v, 0) / 4, slope });
    }
  }
  quads.sort((a, b) => b.dist - a.dist);
  for (const q of quads) {
    ctx.fillStyle = terrainColor(q.mx, q.mz, q.h, q.slope, q.dist);
    ctx.beginPath();
    ctx.moveTo(q.proj[0].x, q.proj[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(q.proj[i].x, q.proj[i].y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1.1; ctx.stroke();
  }
  // Ice-strip centreline dashes and threshold bars.
  ctx.strokeStyle = 'rgba(240,248,255,0.85)';
  for (let z = -RUNWAY.length / 2 + 26; z < RUNWAY.length / 2; z += 64) {
    const a = project(cam, 0, 1.2, z), b = project(cam, 0, 1.2, z + 32);
    if (!a || !b) continue;
    ctx.lineWidth = Math.max(1, 260 / a.z);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
}

// ---- scenery objects ------------------------------------------------------
function drawObjects(cam, t) {
  const items = [];
  const add = (x, y, z, fn) => {
    const q = project(cam, x, y, z);
    if (q && q.z < 2100 && q.x > -260 && q.x < W + 260 && q.y < H + 200)
      items.push({ q, fn });
  };
  for (const pine of PINES) add(pine.x, pine.h, pine.z, q => drawPine(q, pine));
  for (const cabin of CABINS) add(cabin.x, cabin.h, cabin.z, q => drawCabin(q, cabin, t));
  add(LIGHTHOUSE.x, LIGHTHOUSE.h, LIGHTHOUSE.z, q => drawLighthouse(cam, q, t));
  for (const s of STRIP_LIGHTS) {
    add(s.x, 2, s.z, q => {
      const r = clamp(320 / q.z, 1.2, 6);
      const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 3.4);
      g.addColorStop(0, 'rgba(255,196,92,0.95)');
      g.addColorStop(1, 'rgba(255,196,92,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(q.x, q.y, r * 3.4, 0, Math.PI * 2); ctx.fill();
    });
  }
  items.sort((a, b) => b.q.z - a.q.z);
  for (const it of items) it.fn(it.q);
}

function drawPine(q, pine) {
  const h = 7200 * pine.s / q.z;
  if (h < 3) return;
  const w = h * 0.34;
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(q.x - w * 0.05, q.y - h * 0.16, w * 0.1, h * 0.16);
  for (let i = 0; i < 3; i++) {
    const ty = q.y - h * (0.12 + i * 0.27);
    const tw = w * (1 - i * 0.26);
    ctx.fillStyle = i === 2 ? '#1d5c46' : '#17493a';
    ctx.beginPath();
    ctx.moveTo(q.x - tw / 2, ty);
    ctx.lineTo(q.x + tw / 2, ty);
    ctx.lineTo(q.x, ty - h * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(235,245,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(q.x - tw * 0.20, ty - h * 0.30);
    ctx.lineTo(q.x + tw * 0.20, ty - h * 0.30);
    ctx.lineTo(q.x, ty - h * 0.42);
    ctx.closePath(); ctx.fill();
  }
}

function drawCabin(q, cabin, t) {
  const s = 7200 * cabin.s / q.z;
  if (s < 4) return;
  const w = s, h = s * 0.52;
  ctx.fillStyle = '#5d3d24';
  ctx.fillRect(q.x - w / 2, q.y - h, w, h);
  ctx.fillStyle = '#3c2817';
  ctx.beginPath();
  ctx.moveTo(q.x - w * 0.62, q.y - h);
  ctx.lineTo(q.x + w * 0.62, q.y - h);
  ctx.lineTo(q.x, q.y - h - s * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(240,248,255,0.9)';
  ctx.lineWidth = Math.max(1, s * 0.045);
  ctx.beginPath();
  ctx.moveTo(q.x - w * 0.62, q.y - h);
  ctx.lineTo(q.x, q.y - h - s * 0.42);
  ctx.lineTo(q.x + w * 0.62, q.y - h);
  ctx.stroke();
  // Warm windows and a thread of chimney smoke.
  ctx.fillStyle = 'rgba(255,196,92,0.96)';
  ctx.fillRect(q.x - w * 0.32, q.y - h * 0.68, w * 0.2, h * 0.34);
  ctx.fillRect(q.x + w * 0.13, q.y - h * 0.68, w * 0.2, h * 0.34);
  ctx.fillStyle = 'rgba(220,232,248,0.35)';
  for (let i = 0; i < 3; i++) {
    const yy = q.y - h - s * (0.5 + i * 0.22) - Math.sin(t * 1.6 + i) * 2;
    ctx.beginPath();
    ctx.arc(q.x + w * 0.3 + i * s * 0.07, yy, s * (0.07 + i * 0.035),
            0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLighthouse(cam, q, t) {
  const s = 34000 / q.z;
  if (s < 6) return;
  const w = s * 0.30, h = s;
  // Rotating beam first, behind the tower.
  const beamA = t * 0.55;
  const bx = LIGHTHOUSE.x + Math.sin(beamA) * 900;
  const bz = LIGHTHOUSE.z + Math.cos(beamA) * 900;
  const bp = project(cam, bx, LIGHTHOUSE.h + 150, bz);
  const lamp = { x: q.x, y: q.y - h };
  if (bp) {
    const g = ctx.createLinearGradient(lamp.x, lamp.y, bp.x, bp.y);
    g.addColorStop(0, 'rgba(255,232,160,0.42)');
    g.addColorStop(1, 'rgba(255,232,160,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(lamp.x, lamp.y);
    ctx.lineTo(bp.x, bp.y - s * 0.16);
    ctx.lineTo(bp.x, bp.y + s * 0.16);
    ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#eef3fa' : '#c23b2e';
    const y0 = q.y - h * i / 4, y1 = q.y - h * (i + 1) / 4;
    const w0 = w * (1 - i * 0.09), w1 = w * (1 - (i + 1) * 0.09);
    ctx.beginPath();
    ctx.moveTo(q.x - w0 / 2, y0); ctx.lineTo(q.x + w0 / 2, y0);
    ctx.lineTo(q.x + w1 / 2, y1); ctx.lineTo(q.x - w1 / 2, y1);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#22344c';
  ctx.fillRect(q.x - w * 0.34, q.y - h - s * 0.10, w * 0.68, s * 0.10);
  const lg = ctx.createRadialGradient(lamp.x, lamp.y - s * 0.05, 0,
                                      lamp.x, lamp.y - s * 0.05, s * 0.34);
  lg.addColorStop(0, 'rgba(255,240,190,1)');
  lg.addColorStop(0.25, 'rgba(255,214,110,0.75)');
  lg.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(lamp.x, lamp.y - s * 0.05, s * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

// ---- lantern rings --------------------------------------------------------
function ringBasis(i) {
  const ring = RINGS[i];
  const prev = i === 0 ? { x: 0, z: 0 } : RINGS[i - 1];
  let dx = ring.x - prev.x, dz = ring.z - prev.z;
  const len = Math.hypot(dx, dz) || 1;
  dx /= len; dz /= len;
  return { right: { x: dz, z: -dx }, dir: { x: dx, z: dz } };
}

function drawRings(cam, t) {
  const order = RINGS.map((r, i) => {
    const q = project(cam, r.x, r.y, r.z);
    return { i, z: q ? q.z : -1 };
  }).filter(o => o.z > 0).sort((a, b) => b.z - a.z);
  for (const { i } of order) {
    const ring = RINGS[i];
    const { right } = ringBasis(i);
    const pts = [];
    for (let k = 0; k <= 40; k++) {
      const a = k / 40 * Math.PI * 2;
      const x = ring.x + right.x * Math.cos(a) * ring.r;
      const z = ring.z + right.z * Math.cos(a) * ring.r;
      const y = ring.y + Math.sin(a) * ring.r;
      pts.push(project(cam, x, y, z));
    }
    if (pts.some(q => !q)) continue;
    const isNext = i === game.ring;
    const done = i < game.ring;
    const pulse = isNext ? 0.75 + 0.25 * Math.sin(t * 4.4) : 1;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (const q of pts) ctx.lineTo(q.x, q.y);
    ctx.strokeStyle = done ? 'rgba(90,255,170,0.30)'
      : isNext ? `rgba(255,196,92,${0.34 * pulse})`
      : 'rgba(110,230,220,0.20)';
    ctx.lineWidth = clamp(5200 / pts[0].z, 3, 22);
    ctx.stroke();
    ctx.strokeStyle = done ? 'rgba(120,255,190,0.75)'
      : isNext ? '#ffd98a' : 'rgba(150,240,230,0.8)';
    ctx.lineWidth = clamp(1500 / pts[0].z, 1.4, 6);
    ctx.stroke();
    // Twelve lantern orbs strung around the hoop.
    for (let k = 0; k < 12; k++) {
      const q = pts[Math.round(k / 12 * 40)];
      const r = clamp(900 / q.z, 1.6, 8) * (isNext ? pulse : 1);
      const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 3);
      const col = done ? '120,255,190' : isNext ? '255,205,110' : '140,240,230';
      g.addColorStop(0, `rgba(${col},0.95)`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(q.x, q.y, r * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff7e0';
      ctx.beginPath(); ctx.arc(q.x, q.y, r * 0.55, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ---- HUD ------------------------------------------------------------------
function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(6,18,38,0.72)';
  ctx.strokeStyle = 'rgba(120,200,240,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill(); ctx.stroke();
}

function drawHUD(t) {
  const p = game.plane;
  const alt = Math.max(0, Math.round((p.y - groundHeight(p.x, p.z)) * 3.28));
  const spd = Math.round(p.speed * 1.94);
  let hdg = Math.round(p.heading * 180 / Math.PI) % 360;
  if (hdg < 0) hdg += 360;

  panel(22, 20, 300, 92);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 15px ui-monospace, monospace';
  ctx.fillText('ALT ft', 40, 48); ctx.fillText('SPD kt', 140, 48);
  ctx.fillText('HDG °', 240, 48);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 34px ui-monospace, monospace';
  ctx.fillText(String(alt).padStart(4, '0'), 38, 90);
  ctx.fillText(String(spd).padStart(3, '0'), 138, 90);
  ctx.fillText(String(hdg).padStart(3, '0'), 238, 90);

  // Compass tape.
  panel(W / 2 - 190, 20, 380, 46);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(W / 2 - 190, 20, 380, 46, 12); ctx.clip();
  ctx.font = '700 17px ui-monospace, monospace'; ctx.textAlign = 'center';
  for (let k = -5; k <= 5; k++) {
    const deg = ((Math.round(hdg / 15) + k) * 15 % 360 + 360) % 360;
    let d = deg - hdg;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    const x = W / 2 + d * 3.1;
    const label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S'
      : deg === 270 ? 'W' : String(Math.round(deg / 10));
    ctx.fillStyle = deg % 90 === 0 ? '#ffd98a' : '#cfe8ff';
    ctx.fillText(label, x, 50);
    ctx.fillRect(x - 1, 54, 2, 8);
  }
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 7, 20); ctx.lineTo(W / 2 + 7, 20);
  ctx.lineTo(W / 2, 31); ctx.closePath(); ctx.fill();
  ctx.restore(); ctx.textAlign = 'left';

  panel(W - 322, 20, 300, 92);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 15px ui-monospace, monospace';
  ctx.fillText('LANTERN RINGS', W - 304, 48);
  ctx.fillText('SCORE', W - 150, 48);
  ctx.fillStyle = '#ffd98a'; ctx.font = '700 34px ui-monospace, monospace';
  ctx.fillText(`${Math.min(game.ring, 8)} / 8`, W - 304, 90);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(game.score), W - 150, 90);

  // Artificial horizon + throttle, bottom left.
  panel(22, H - 158, 210, 136);
  const hx = 92, hy = H - 90, hr = 46;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-p.bank);
  ctx.fillStyle = '#1c4d7a'; ctx.fillRect(-hr, -hr + p.pitch * 60, hr * 2, hr * 2);
  ctx.fillStyle = '#d9e7f5'; ctx.fillRect(-hr, p.pitch * 60, hr * 2, hr * 2);
  ctx.restore();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hx - 30, hy); ctx.lineTo(hx - 9, hy); ctx.lineTo(hx, hy + 7);
  ctx.lineTo(hx + 9, hy); ctx.lineTo(hx + 30, hy); ctx.stroke();
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 13px ui-monospace, monospace';
  ctx.fillText('THR', 158, H - 128);
  ctx.fillStyle = 'rgba(120,200,240,0.25)';
  ctx.fillRect(158, H - 118, 26, 84);
  ctx.fillStyle = '#ffb84d';
  ctx.fillRect(158, H - 118 + 84 * (1 - p.throttle), 26, 84 * p.throttle);
  if (p.airborne && p.speed < 21) {
    ctx.fillStyle = Math.sin(t * 8) > 0 ? '#ff5a4d' : '#ffd0c8';
    ctx.font = '700 19px ui-monospace, monospace';
    ctx.fillText('STALL', 44, H - 168);
  }

  drawMinimap();
  drawNextMarker(t);

  if (game.messageT > 0 && game.state === 'fly') {
    ctx.font = '600 24px system-ui, sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(game.message).width + 44;
    panel(W / 2 - w / 2, H - 92, w, 48);
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(game.message, W / 2, H - 60);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = 'rgba(207,232,255,0.75)';
  ctx.font = '500 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Shift/Ctrl throttle · W/S pitch · A/D bank · mouse steers · R restart · M mute',
               W / 2, H - 16);
  ctx.textAlign = 'left';
}

function drawMinimap() {
  const x0 = W - 232, y0 = H - 232, size = 210;
  panel(x0, y0, size, size);
  const map = (x, z) => [x0 + size / 2 + x / 1900 * size / 2,
                          y0 + size / 2 - z / 1900 * size / 2];
  ctx.fillStyle = 'rgba(70,150,210,0.55)';
  const [lx, ly] = map(780, -420);
  ctx.beginPath(); ctx.ellipse(lx, ly, 34, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath();
  let [sx, sy] = map(0, 0); ctx.moveTo(sx, sy);
  for (const r of RINGS) { const [rx, ry] = map(r.x, r.z); ctx.lineTo(rx, ry); }
  ctx.lineTo(sx, sy); ctx.stroke();
  RINGS.forEach((r, i) => {
    const [rx, ry] = map(r.x, r.z);
    ctx.fillStyle = i < game.ring ? '#6effb4' : i === game.ring ? '#ffd98a' : '#8fe8dc';
    ctx.beginPath(); ctx.arc(rx, ry, i === game.ring ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  });
  const p = game.plane;
  const [px, py] = map(p.x, p.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(p.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -8); ctx.lineTo(5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 12px ui-monospace, monospace';
  ctx.fillText('VALLEY', x0 + 12, y0 + 20);
}

function drawNextMarker(t) {
  if (game.state === 'done' || game.state === 'crash') return;
  const target = game.ring < 8 ? RINGS[game.ring] : { x: 0, y: 20, z: 0 };
  const cam = camera();
  const q = project(cam, target.x, target.y, target.z);
  const p = game.plane;
  const dist = Math.round(Math.hypot(target.x - p.x, target.z - p.z));
  ctx.font = '700 17px ui-monospace, monospace'; ctx.textAlign = 'center';
  if (q && q.x > 60 && q.x < W - 60 && q.y > 90 && q.y < H - 60) {
    const bob = Math.sin(t * 4) * 4;
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.moveTo(q.x - 11, q.y - 86 + bob); ctx.lineTo(q.x + 11, q.y - 86 + bob);
    ctx.lineTo(q.x, q.y - 68 + bob); ctx.closePath(); ctx.fill();
    ctx.fillText(game.ring < 8 ? `RING ${game.ring + 1} · ${dist}m` : `HOME · ${dist}m`,
                 q.x, q.y - 96 + bob);
  } else {
    const ang = Math.atan2(target.x - p.x, target.z - p.z) - p.heading;
    const ax = W / 2 + Math.sin(ang) * 330, ay = H * 0.42 - Math.cos(ang) * 60;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.moveTo(0, -18); ctx.lineTo(12, 10); ctx.lineTo(-12, 10);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(`${dist}m`, ax, ay + 34);
  }
  ctx.textAlign = 'left';
}

// ---- overlays -------------------------------------------------------------
function drawTitle() {
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(60,255,190,0.65)'; ctx.shadowBlur = 26;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 84px system-ui, sans-serif';
  ctx.fillText('AURORA COURIER', W / 2, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText('P O L A R   N I G H T   R U N', W / 2, 212);
  ctx.fillStyle = 'rgba(230,244,255,0.94)';
  ctx.font = '500 22px system-ui, sans-serif';
  ctx.fillText('Thread eight lantern rings over the frozen valley, then land home on the ice.',
               W / 2, 262);
  const pulse = 0.72 + 0.28 * Math.sin(performance.now() / 380);
  ctx.fillStyle = `rgba(255,217,138,${pulse})`;
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to roll', W / 2, H - 118);
  ctx.textAlign = 'left';
}

function drawEndCard() {
  const mins = Math.floor(game.time / 60);
  const secs = Math.floor(game.time % 60);
  panel(W / 2 - 300, 150, 600, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a'; ctx.font = '800 52px system-ui, sans-serif';
  ctx.fillText(game.state === 'done' ? 'LANTERNS DELIVERED' : 'IN THE SNOW',
               W / 2, 232);
  ctx.fillStyle = '#ffffff'; ctx.font = '600 27px system-ui, sans-serif';
  if (game.state === 'done') {
    const stars = game.score >= 1500 ? '★★★' : game.score >= 1100 ? '★★☆' : '★☆☆';
    ctx.fillStyle = '#ffd98a'; ctx.font = '800 46px system-ui, sans-serif';
    ctx.fillText(stars, W / 2, 300);
    ctx.fillStyle = '#ffffff'; ctx.font = '600 27px system-ui, sans-serif';
    ctx.fillText(`Score ${game.score} · ${mins}:${String(secs).padStart(2, '0')} · all 8 rings`,
                 W / 2, 356);
    ctx.fillText('The village glows a little warmer tonight.', W / 2, 400);
  } else {
    ctx.fillText(`Rings threaded: ${Math.min(game.ring, 8)} / 8 · Score ${game.score}`,
                 W / 2, 320);
    ctx.fillText('The lanterns are damp, but the aurora forgives.', W / 2, 368);
  }
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 23px system-ui, sans-serif';
  ctx.fillText('Press R to fly again', W / 2, 448);
  ctx.textAlign = 'left';
}

// ---- sound (tiny WebAudio: engine hum + ring chime) -----------------------
function ensureAudio() {
  if (audio || SHOT) return;
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ac.createOscillator(); osc.type = 'sawtooth';
    const filt = ac.createBiquadFilter(); filt.type = 'lowpass';
    filt.frequency.value = 420;
    const gain = ac.createGain(); gain.gain.value = 0;
    osc.connect(filt).connect(gain).connect(ac.destination);
    osc.start();
    audio = { ac, osc, gain };
  } catch { audio = null; }
}

function chime(good) {
  if (!audio || game.muted) return;
  const { ac } = audio;
  [good ? 880 : 196, good ? 1318 : 147].forEach((freq, i) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.16, ac.currentTime + i * 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + i * 0.12 + 0.5);
    o.connect(g).connect(ac.destination);
    o.start(ac.currentTime + i * 0.12);
    o.stop(ac.currentTime + i * 0.12 + 0.55);
  });
}

// ---- update ---------------------------------------------------------------
function update(dt) {
  const p = game.plane;
  if (game.messageT > 0) game.messageT -= dt;
  if (game.state !== 'fly') return;
  game.time += dt;
  const ev = stepPlane(p, readInput(), dt);
  if (ev === 'liftoff') say('Airborne — follow the gold marker to ring 1');
  if (ev === 'touchdown-strip') {
    if (game.ring >= 8) {
      game.score += Math.max(0, 600 - Math.floor(game.time) * 2);
      game.state = 'done'; chime(true);
    } else say('Home strip — throttle up and go again');
  }
  if (ev === 'touchdown-field') say('Snow landing — throttle up to take off again');
  if (ev === 'crash') { game.state = 'crash'; chime(false); }

  if (game.ring < 8 && p.airborne) {
    const r = RINGS[game.ring];
    const d = Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z);
    if (d < r.r) {
      const centre = d < 24;
      game.score += centre ? 200 : 120;
      game.ring++;
      chime(true);
      say(game.ring >= 8 ? 'All eight lit — bring her home to the ice-strip'
        : centre ? `Dead centre! +200 — ring ${game.ring + 1} ahead`
        : `Ring lit +120 — ring ${game.ring + 1} ahead`);
    }
  }
  if (audio) {
    audio.osc.frequency.value = 52 + p.throttle * 74 + p.speed * 0.35;
    audio.gain.gain.value = game.muted ? 0 : 0.012 + p.throttle * 0.035;
  }
}

// ---- screenshot scenes ------------------------------------------------------
function setShot(n) {
  const p = game.plane;
  game.state = 'fly'; game.started = true;
  if (n === '1') {
    Object.assign(p, { x: 0, y: 138, z: 420, heading: 0.06, pitch: 0.05,
                       bank: -0.14, speed: 46, throttle: 0.72, airborne: true });
    game.ring = 0; game.score = 0; game.state = 'title';
  } else if (n === '2') {
    Object.assign(p, { x: 1040, y: 246, z: -40, heading: 3.02, pitch: 0.03,
                       bank: -0.44, speed: 54, throttle: 0.8, airborne: true });
    game.ring = 4; game.score = 640;
  } else if (n === '3') {
    Object.assign(p, { x: 8, y: 74, z: -760, heading: 0.01, pitch: -0.06,
                       bank: 0.05, speed: 40, throttle: 0.34, airborne: true });
    game.ring = 8; game.score = 1320;
  } else if (n === '4') {
    Object.assign(p, { x: 0, y: 3, z: -120, heading: 0.03, pitch: 0,
                       bank: 0, speed: 0, throttle: 0, airborne: false });
    game.ring = 8; game.score = 1640; game.time = 214; game.state = 'done';
  }
  game.messageT = 0;
}
if (SHOT) setShot(SHOT);

// ---- render + loop ----------------------------------------------------------
const snow = Array.from({ length: 130 }, (_, i) => ({
  x: hash(i, 31), y: hash(i, 32), s: 0.4 + hash(i, 33),
}));

function render(t) {
  const cam = camera();
  const p = game.plane;
  drawSky(cam, t);
  drawTerrain(cam);
  drawObjects(cam, t);
  drawRings(cam, t);

  // The aircraft, lower-centre, riding its pitch and bank.
  const px = W / 2 - p.bank * 46;
  const py = H * 0.66 + p.pitch * 90;
  if (!p.crashed) drawPlane(ctx, px, py, 430, p, t);

  // Drifting snow in the slipstream.
  ctx.fillStyle = 'rgba(240,248,255,0.75)';
  for (const flake of snow) {
    const fx = ((flake.x + t * 0.012 * flake.s) % 1) * W;
    const fy = ((flake.y + t * 0.05 * flake.s) % 1) * H;
    ctx.fillRect(fx, fy, 2.2 * flake.s, 2.2 * flake.s);
  }

  drawHUD(t);
  if (game.state === 'title') drawTitle();
  if (game.state === 'done' || game.state === 'crash') drawEndCard();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) update(dt);
  render(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
