// plane.js — the courier ski-plane: a small flight model (throttle,
// lift, stall, ground roll, gentle-or-damp landing) and the hand-drawn
// chase-view aircraft with its glowing lantern cargo.

import { groundHeight, onRunway } from './world.js';

export function newPlane() {
  return {
    x: 0, y: 3, z: -260,          // lined up at the south end of the strip
    heading: 0, pitch: 0, bank: 0,
    speed: 0, vy: 0, throttle: 0,
    airborne: false, crashed: false, landed: false,
  };
}

// Advance the flight model. input: {pitch, bank, throttle} in [-1,1]
// (throttle is a delta). Returns events: 'liftoff' | 'touchdown' |
// 'crash' | null, plus landing quality on touchdown.
export function stepPlane(p, input, dt) {
  if (p.crashed) return null;
  p.throttle = clamp(p.throttle + input.throttle * dt * 0.55, 0, 1);

  const ground = groundHeight(p.x, p.z);
  const agl = p.y - ground;

  if (!p.airborne) {
    // Ground roll: throttle accelerates, drag and snow friction oppose.
    p.speed += (p.throttle * 17 - p.speed * 0.16 - 1.4) * dt;
    p.speed = clamp(p.speed, 0, 62);
    p.heading += input.bank * dt * Math.min(1, p.speed / 18) * 0.5;
    p.bank += (input.bank * 0.10 - p.bank) * dt * 4;
    p.pitch += ((input.pitch > 0 && p.speed > 24 ? 0.16 : 0) - p.pitch) * dt * 3;
    move(p, dt);
    p.y = groundHeight(p.x, p.z) + 3;
    if (p.speed > 27 && input.pitch > 0.25) {
      p.airborne = true;
      p.vy = 4;
      return 'liftoff';
    }
    if (p.speed > 34 && !onRunway(p.x, p.z) && agl < 6 &&
        groundHeight(p.x, p.z) > 26) {
      p.crashed = true;
      return 'crash';
    }
    return null;
  }

  // Airborne: bank turns, pitch trades speed for height, lift holds
  // the nose up until the stall speed, then it drops.
  const stall = p.speed < 21;
  p.bank += (input.bank * 0.85 - p.bank) * dt * 2.6;
  const pitchTarget = input.pitch * 0.42 - (stall ? 0.34 : 0);
  p.pitch += (pitchTarget - p.pitch) * dt * 2.2;
  p.heading += Math.sin(p.bank) * dt * (30 / Math.max(18, p.speed)) * 1.55;
  p.speed += (p.throttle * 30 - 9 - p.speed * 0.16 -
              Math.sin(p.pitch) * 26) * dt;
  p.speed = clamp(p.speed, 6, 86);
  const liftSink = stall ? -7.5 : 0;
  p.vy = Math.sin(p.pitch) * p.speed * 0.82 + liftSink -
         Math.abs(Math.sin(p.bank)) * 2.2;
  move(p, dt);
  p.y += p.vy * dt;
  if (p.y > 620) { p.y = 620; p.vy = Math.min(p.vy, 0); }

  const g2 = groundHeight(p.x, p.z);
  if (p.y <= g2 + 3) {
    const gentle = p.vy > -6.5 && Math.abs(p.bank) < 0.30 &&
                   p.speed < 52 && p.pitch > -0.22;
    const onStrip = onRunway(p.x, p.z);
    p.y = g2 + 3;
    if (gentle && (onStrip || p.speed < 38)) {
      p.airborne = false;
      p.landed = true;
      p.pitch = 0; p.bank *= 0.4; p.vy = 0;
      return onStrip ? 'touchdown-strip' : 'touchdown-field';
    }
    p.crashed = true;
    return 'crash';
  }
  return null;
}

function move(p, dt) {
  p.x += Math.sin(p.heading) * Math.cos(p.pitch) * p.speed * dt;
  p.z += Math.cos(p.heading) * Math.cos(p.pitch) * p.speed * dt;
  // Soft valley walls: nudge the heading back toward the middle.
  const d = Math.hypot(p.x, p.z);
  if (d > 2300) {
    const home = Math.atan2(-p.x, -p.z);
    let diff = home - p.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    p.heading += diff * dt * 0.35;
  }
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// Draw the ski-plane from behind and slightly above, centred at (cx,cy)
// with wingspan w. Bank rolls the whole aircraft; pitch shifts it in
// frame; the prop is a translucent disc; lanterns glow in the cargo pod.
export function drawPlane(ctx, cx, cy, w, p, t) {
  const s = w / 340;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.bank * 0.92);
  ctx.scale(s, s);

  // Lantern glow spilling from the cargo pod.
  const glow = ctx.createRadialGradient(0, 26, 4, 0, 26, 120);
  glow.addColorStop(0, 'rgba(255,190,90,0.50)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 26, 120, 0, Math.PI * 2); ctx.fill();

  // Main wing (high-wing, slight dihedral), red tips, snow on top.
  wing(ctx, -168, 118, -6, -26);
  wing(ctx, 168, 118, 6, -26);
  // Tailplane and fin.
  ctx.fillStyle = '#b83a2e';
  poly(ctx, [[-58, 34], [58, 34], [44, 48], [-44, 48]]);

  // Fuselage: cream body, red cheatline, dark cabin glass.
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, '#c9d4e2'); body.addColorStop(0.5, '#fdf6e9');
  body.addColorStop(1, '#b9c6d8');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -64);
  ctx.bezierCurveTo(30, -58, 36, -18, 30, 22);
  ctx.bezierCurveTo(26, 48, 12, 60, 0, 60);
  ctx.bezierCurveTo(-12, 60, -26, 48, -30, 22);
  ctx.bezierCurveTo(-36, -18, -30, -58, 0, -64);
  ctx.fill();
  ctx.fillStyle = '#b83a2e';
  ctx.fillRect(-31, 8, 62, 9);
  ctx.fillStyle = '#16324a';
  ctx.beginPath();
  ctx.moveTo(-19, -44); ctx.lineTo(19, -44); ctx.lineTo(23, -14);
  ctx.lineTo(-23, -14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(170,220,255,0.55)';
  ctx.fillRect(-19, -44, 12, 30);

  // Cargo pod with three lit lanterns.
  ctx.fillStyle = '#7c4a26';
  roundRect(ctx, -30, 26, 60, 26, 8); ctx.fill();
  for (let i = -1; i <= 1; i++) {
    const flicker = 0.85 + 0.15 * Math.sin(t * 9 + i * 2.1);
    ctx.fillStyle = `rgba(255,${Math.round(196 * flicker)},92,0.95)`;
    ctx.beginPath(); ctx.arc(i * 17, 39, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(i * 17, 39, 6.5, 0, Math.PI * 2); ctx.stroke();
  }

  // Skis and struts.
  ctx.strokeStyle = '#33475e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  line(ctx, -18, 44, -34, 74); line(ctx, 18, 44, 34, 74);
  ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 6;
  line(ctx, -52, 78, -16, 78); line(ctx, 16, 78, 52, 78);
  ctx.lineWidth = 5;
  line(ctx, -52, 78, -58, 70); line(ctx, 52, 78, 58, 70);

  // Propeller disc at the nose (seen edge-on from behind as a shimmer).
  const blur = 0.10 + p.throttle * 0.16;
  ctx.fillStyle = `rgba(220,235,255,${blur})`;
  ctx.beginPath(); ctx.ellipse(0, -66, 58, 7, 0, 0, Math.PI * 2); ctx.fill();

  // Navigation lights: red left, green right, white tail strobe.
  light(ctx, -166, -22, '#ff4b3e', t);
  light(ctx, 166, -22, '#3eff8a', t);
  if (Math.sin(t * 4.2) > 0.86) light(ctx, 0, 58, '#ffffff', t);

  ctx.restore();
}

function wing(ctx, tipX, rootY, rootX, tipY) {
  const dir = Math.sign(tipX);
  ctx.fillStyle = '#e8eef6';
  poly(ctx, [[rootX, -34], [tipX, tipY - 8], [tipX, tipY + 9], [rootX, -8]]);
  ctx.fillStyle = '#d94f3d';
  poly(ctx, [[tipX - dir * 34, tipY - 6], [tipX, tipY - 8],
             [tipX, tipY + 9], [tipX - dir * 34, tipY + 8]]);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  poly(ctx, [[rootX, -34], [tipX, tipY - 8], [tipX, tipY - 3], [rootX, -28]]);
  // Strut down to the fuselage.
  ctx.strokeStyle = '#9db2c8'; ctx.lineWidth = 4;
  line(ctx, dir * 92, tipY + 6, dir * 22, 30);
}

function light(ctx, x, y, color, t) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, 17);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
}

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
