// Stone physics: pebbled-ice friction, spin-driven curl, sweeping and elastic collisions.
import { SHEET, CENTRE_Y, HOUSE_X, BACK_X, HOG_FAR, STONE_R, FRICTION, SWEEP_FRICTION, CURL_ACCEL, clamp, dist } from './config.js';

let nextId = 1;
export function makeStone(team, x, y) {
  return { id: nextId++, team, x, y, vx: 0, vy: 0, spin: 1, angle: 0, moving: false, out: false, touched: false, trail: [] };
}
export function speedOf(s) { return Math.hypot(s.vx, s.vy); }
export function anyMoving(stones) { return stones.some(s => !s.out && speedOf(s) > 4); }

// Advance every stone one fixed step. `sweeping` applies to the delivered stone only.
export function stepPhysics(stones, dt, sweeping, events) {
  for (const s of stones) {
    if (s.out) continue;
    const sp = speedOf(s);
    if (sp <= 0) continue;
    const ux = s.vx / sp, uy = s.vy / sp;
    const drag = FRICTION * (sweeping && s.delivered ? SWEEP_FRICTION : 1);
    // Curl: the turning stone grips and bends sideways, harder as it slows.
    // Sweeping straightens the line as well as carrying it farther.
    const curl = CURL_ACCEL * s.spin * clamp(1.25 - sp / 420, 0.15, 1.15) * (sweeping && s.delivered ? 0.45 : 1);
    s.vx += (-uy * curl - ux * drag) * dt;
    s.vy += (ux * curl - uy * drag) * dt;
    if (speedOf(s) < drag * dt * 1.4 && sp < 26) { s.vx = 0; s.vy = 0; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.angle += s.spin * dt * (0.6 + sp / 300);
    if (s.delivered && sp > 30) {
      s.trail.push({ x: s.x, y: s.y, swept: !!sweeping });
      if (s.trail.length > 260) s.trail.shift();
    }
    // Out of play: side lines, back line, or stopping short of the far hog untouched.
    if (s.y < SHEET.y + STONE_R * 0.5 || s.y > SHEET.y + SHEET.h - STONE_R * 0.5 || s.x > BACK_X + STONE_R) {
      if (!s.out) events.push({ type: 'out', stone: s });
      s.out = true; s.vx = 0; s.vy = 0;
    }
  }
  // Equal-mass elastic collisions, with a little energy loss like granite on granite.
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (a.out || b.out) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = STONE_R * 2;
    if (d === 0 || d >= min) continue;
    const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap; b.x += nx * overlap; b.y += ny * overlap;
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (rel <= 0) continue;
    const kick = rel * 0.94;
    a.vx -= kick * nx; a.vy -= kick * ny; b.vx += kick * nx; b.vy += kick * ny;
    a.touched = b.touched = true;
    if (a.delivered) a.hitSomething = true;
    if (b.delivered) b.hitSomething = true;
    events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: rel });
  }
}

// Hog-line rule, simplified: a delivered stone that stops short of the far hog
// without touching anything is removed.
export function applyHogRule(stone, events) {
  if (stone && !stone.out && !stone.hitSomething && stone.x < HOG_FAR) {
    stone.out = true; events.push({ type: 'hogged', stone });
    return true;
  }
  return false;
}

// Predict the delivered stone's path (no collisions) for the aim preview.
export function predictPath(angle, power, spin) {
  const pts = [];
  let x = 150, y = CENTRE_Y, vx = Math.cos(angle) * power, vy = Math.sin(angle) * power;
  const dt = 1 / 60;
  for (let i = 0; i < 520; i++) {
    const sp = Math.hypot(vx, vy);
    if (sp < 8) break;
    const ux = vx / sp, uy = vy / sp;
    const curl = CURL_ACCEL * spin * clamp(1.25 - sp / 420, 0.15, 1.15);
    vx += (-uy * curl - ux * FRICTION) * dt;
    vy += (ux * curl - uy * FRICTION) * dt;
    x += vx * dt; y += vy * dt;
    if (i % 7 === 0) pts.push({ x, y });
    if (x > BACK_X + 30 || y < SHEET.y || y > SHEET.y + SHEET.h) break;
  }
  return { pts, end: { x, y } };
}

// Weight needed to stop near a target x on a straight-ish line: v = sqrt(2*a*d).
export function weightFor(targetX, extra = 0) {
  const d = Math.max(60, targetX - 150 + extra);
  return Math.sqrt(2 * FRICTION * d);
}
export function shotStone(stones) {
  let best = null, bestD = 1e9;
  for (const s of stones) {
    if (s.out) continue;
    const d = dist(s.x, s.y, HOUSE_X, CENTRE_Y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best && bestD <= 132 + STONE_R * 0.4 ? best : null;
}
