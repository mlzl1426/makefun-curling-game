// All drawing: pebbled sheet, house rings, stones, sweepers, brush trail and the scoreboard.
import { W, H, SHEET, CENTRE_Y, HACK_X, HOUSE_X, HOUSE_R, HOG_NEAR, HOG_FAR, BACK_X, STONE_R, TEAMS, SHOT_CALLS, clamp } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function text(ctx, s, x, y, size, color, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

export function drawSheet(ctx, t) {
  const g = ctx.createLinearGradient(0, SHEET.y, 0, SHEET.y + SHEET.h);
  g.addColorStop(0, '#eaf6ff'); g.addColorStop(0.5, '#d7ecfb'); g.addColorStop(1, '#c4e2f6');
  ctx.fillStyle = g; rr(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); ctx.fill();
  // Pebble speckle, deterministic so the ice does not shimmer.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 420; i++) {
    const x = SHEET.x + ((i * 173) % SHEET.w), y = SHEET.y + ((i * 97) % SHEET.h);
    ctx.fillRect(x, y, 2.4, 2.4);
  }
  // House rings: blue 12ft, white 8ft, red 4ft, white button.
  const rings = ['#2b6cb0', '#ffffff', '#d92b2b', '#ffffff'];
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(HOUSE_X, CENTRE_Y, HOUSE_R[i], 0, 7);
    ctx.fillStyle = rings[i]; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(20,60,100,0.35)'; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(HOUSE_X, CENTRE_Y, 4, 0, 7); ctx.fillStyle = '#123a5c'; ctx.fill();
  // Lines: centre, tee, hog lines, back line, hack.
  ctx.strokeStyle = 'rgba(18,58,92,0.55)'; ctx.lineWidth = 2;
  line(ctx, SHEET.x + 8, CENTRE_Y, SHEET.x + SHEET.w - 8, CENTRE_Y);
  line(ctx, HOUSE_X, SHEET.y + 10, HOUSE_X, SHEET.y + SHEET.h - 10);
  ctx.strokeStyle = '#d92b2b'; ctx.lineWidth = 7;
  line(ctx, HOG_NEAR, SHEET.y + 8, HOG_NEAR, SHEET.y + SHEET.h - 8);
  line(ctx, HOG_FAR, SHEET.y + 8, HOG_FAR, SHEET.y + SHEET.h - 8);
  ctx.strokeStyle = 'rgba(18,58,92,0.7)'; ctx.lineWidth = 3;
  line(ctx, BACK_X, SHEET.y + 8, BACK_X, SHEET.y + SHEET.h - 8);
  ctx.fillStyle = '#123a5c';
  ctx.fillRect(HACK_X - 26, CENTRE_Y - 20, 10, 40);
  text(ctx, 'HACK', HACK_X - 21, CENTRE_Y + 38, 13, '#41627f', 'center');
  text(ctx, 'HOG LINE', HOG_FAR, SHEET.y + 24, 13, '#b02020', 'center');
  text(ctx, 'BACK LINE', BACK_X, SHEET.y + 24, 13, '#41627f', 'center');
  // Free-guard-zone shading between hog line and house.
  ctx.fillStyle = 'rgba(43,108,176,0.07)';
  ctx.fillRect(HOG_FAR, SHEET.y + 6, HOUSE_X - HOUSE_R[0] - HOG_FAR, SHEET.h - 12);
  text(ctx, 'FREE GUARD ZONE', (HOG_FAR + HOUSE_X - HOUSE_R[0]) / 2, SHEET.y + SHEET.h - 24, 13, '#5b7d99', 'center');
  // Boards with club banners.
  ctx.fillStyle = '#123a5c'; rr(ctx, SHEET.x, SHEET.y - 4, SHEET.w, 8, 4); ctx.fill();
  rr(ctx, SHEET.x, SHEET.y + SHEET.h - 4, SHEET.w, 8, 4); ctx.fill();
  void t;
}
function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

export function drawTrail(ctx, stone) {
  if (!stone || stone.trail.length < 2) return;
  for (let i = 1; i < stone.trail.length; i++) {
    const p = stone.trail[i], q = stone.trail[i - 1];
    ctx.strokeStyle = p.swept ? 'rgba(255,140,0,0.85)' : 'rgba(70,130,180,0.4)';
    ctx.lineWidth = p.swept ? 13 : 5; ctx.lineCap = 'round';
    line(ctx, q.x, q.y, p.x, p.y);
  }
  if (stone.trail.some(p => p.swept)) {
    const p = stone.trail[Math.floor(stone.trail.length * 0.55)];
    text(ctx, 'BRUSH TRAIL', p.x, p.y - 30, 15, '#c25e00', 'center');
  }
}

export function drawStone(ctx, s, highlight) {
  if (s.out) return;
  const team = TEAMS[s.team];
  ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + 6, STONE_R, STONE_R * 0.82, 0, 0, 7);
  ctx.fillStyle = 'rgba(20,50,80,0.28)'; ctx.fill();
  const g = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  g.addColorStop(0, '#f4f7fa'); g.addColorStop(0.65, '#b9c6d2'); g.addColorStop(1, '#77879a');
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#54687c'; ctx.stroke();
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R * 0.62, 0, 7);
  ctx.fillStyle = team.main; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = team.dark; ctx.stroke();
  // Handle, rotated by the stone's turn so spin reads on screen.
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  ctx.fillStyle = team.dark; rr(ctx, -11, -4, 22, 8, 4); ctx.fill();
  ctx.fillStyle = team.light; rr(ctx, -11, -4, 22, 3, 2); ctx.fill();
  ctx.restore();
  if (highlight) {
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 7, 0, 7);
    ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.strokeStyle = '#ffb300'; ctx.stroke(); ctx.setLineDash([]);
  }
}

// Two sweepers scrubbing ahead of the stone, brooms flashing while sweeping.
export function drawSweepers(ctx, stone, sweeping, t) {
  if (!stone || stone.out) return;
  const sp = Math.hypot(stone.vx, stone.vy);
  if (sp < 25) return;
  const ux = stone.vx / sp, uy = stone.vy / sp, px = -uy, py = ux;
  for (const side of [-1, 1]) {
    const bx = stone.x + ux * 42 + px * side * 34, by = stone.y + uy * 42 + py * side * 34;
    const scrub = sweeping ? Math.sin(t * 26 + side * 2) * 11 : Math.sin(t * 5 + side) * 3;
    // Skater body leaning into the brush.
    ctx.beginPath(); ctx.arc(bx - ux * 20, by - uy * 20, 13, 0, 7);
    ctx.fillStyle = TEAMS[stone.team].main; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.beginPath(); ctx.arc(bx - ux * 20, by - uy * 20 - 12, 8, 0, 7);
    ctx.fillStyle = '#f2c49b'; ctx.fill();
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    line(ctx, bx - ux * 12, by - uy * 12, bx + px * scrub, by + py * scrub);
    ctx.fillStyle = sweeping ? '#ff8c00' : '#c98a3d';
    rr(ctx, bx + px * scrub - 13, by + py * scrub - 5, 26, 10, 4); ctx.fill();
  }
  if (sweeping) text(ctx, 'SWEEP! SWEEP!', stone.x + 6, stone.y - 52, 24, '#e65100', 'center', 900);
}

export function drawAim(ctx, state, predicted) {
  const s = { x: HACK_X, y: CENTRE_Y };
  ctx.setLineDash([3, 11]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(217,43,43,0.75)'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(s.x, s.y);
  for (const p of predicted.pts) ctx.lineTo(p.x, p.y);
  ctx.stroke(); ctx.setLineDash([]);
  const e = predicted.end;
  ctx.beginPath(); ctx.arc(e.x, e.y, STONE_R, 0, 7);
  ctx.lineWidth = 3; ctx.strokeStyle = '#d92b2b'; ctx.stroke();
  text(ctx, state.spin > 0 ? 'IN-TURN ↻ curls down' : 'OUT-TURN ↺ curls up', e.x, e.y - 34, 16, '#8f1414', 'center');
  drawStone(ctx, { x: s.x, y: s.y, team: state.turn, angle: state.spin * 0.6, out: false }, true);
}

export function drawHud(ctx, state) {
  ctx.fillStyle = '#0b1c2c'; ctx.fillRect(0, 0, W, 140);
  text(ctx, 'BUTTON OR BUST', 36, 34, 34, '#ffffff');
  text(ctx, 'curl & sweep · hammer-last · take-outs', 38, 66, 16, '#9fc3e0', 'left', 600);
  // End + hammer + stones left, big.
  const hammerTeam = TEAMS[state.hammer];
  rr(ctx, 470, 14, 300, 62, 12); ctx.fillStyle = '#14324e'; ctx.fill();
  text(ctx, `END ${state.end} / ${state.totalEnds}`, 620, 36, 27, '#ffffff', 'center', 900);
  text(ctx, `🔨 HAMMER: ${hammerTeam.name} throws last`, 620, 62, 16, '#ffd54f', 'center');
  for (let team = 0; team < 2; team++) {
    const x = team === 0 ? 806 : 1052;
    rr(ctx, x, 14, 196, 62, 12); ctx.fillStyle = team === 0 ? '#5c1717' : '#5c4a08'; ctx.fill();
    text(ctx, `${TEAMS[team].name}  ${state.score[team]}`, x + 98, 36, 30, '#ffffff', 'center', 900);
    for (let i = 0; i < state.perEnd; i++) {
      ctx.beginPath(); ctx.arc(x + 42 + i * 22, 62, 7, 0, 7);
      ctx.fillStyle = i < state.perEnd - state.thrown[team] ? TEAMS[team].main : 'rgba(255,255,255,0.18)';
      ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.stroke();
    }
  }
  // Scoreboard strip: every end, both teams, current end lit.
  rr(ctx, 36, 92, 1208, 40, 10); ctx.fillStyle = '#10283e'; ctx.fill();
  text(ctx, 'SCOREBOARD', 52, 112, 15, '#9fc3e0');
  for (let e = 0; e < state.totalEnds; e++) {
    const x = 196 + e * 118;
    if (e + 1 === state.end) { rr(ctx, x - 8, 96, 104, 32, 8); ctx.fillStyle = '#1d4a70'; ctx.fill(); }
    const a = state.ends[e] ? state.ends[e][0] : '·', b = state.ends[e] ? state.ends[e][1] : '·';
    text(ctx, `E${e + 1}  ${a}–${b}`, x + 44, 112, 19, e + 1 === state.end ? '#ffffff' : '#b9d4ea', 'center');
  }
}

export function drawControls(ctx, state) {
  ctx.fillStyle = '#0b1c2c'; ctx.fillRect(0, 706, W, 94);
  // Shot-call buttons.
  SHOT_CALLS.forEach((c, i) => {
    const x = 36 + i * 168, active = state.call === c.id;
    rr(ctx, x, 720, 156, 52, 12);
    ctx.fillStyle = active ? '#d92b2b' : '#14324e'; ctx.fill();
    text(ctx, `${i + 1} ${c.label}`, x + 78, 738, 19, '#ffffff', 'center', 900);
    text(ctx, c.hint, x + 78, 758, 12, active ? '#ffd9d4' : '#9fc3e0', 'center', 600);
  });
  // Weight meter with named zones.
  const mx = 560, mw = 380;
  text(ctx, 'WEIGHT', mx, 726, 14, '#9fc3e0');
  const zones = [['GUARD', 0.22, 0.45, '#2b6cb0'], ['DRAW', 0.45, 0.66, '#2e9e5b'], ['TAKE-OUT', 0.66, 1, '#d92b2b']];
  for (const [label, a, b, col] of zones) {
    ctx.fillStyle = col; rr(ctx, mx + a * mw, 738, (b - a) * mw - 3, 20, 5); ctx.fill();
    text(ctx, label, mx + (a + b) / 2 * mw, 748, 12, '#ffffff', 'center');
  }
  const px = mx + clamp(state.power, 0, 1) * mw;
  ctx.fillStyle = '#ffffff'; ctx.beginPath();
  ctx.moveTo(px, 732); ctx.lineTo(px - 8, 720); ctx.lineTo(px + 8, 720); ctx.closePath(); ctx.fill();
  ctx.fillRect(px - 2, 736, 4, 26);
  text(ctx, state.message, 36, 788, 17, '#ffd54f', 'left', 700);
  text(ctx, 'SPACE deliver · hold S SWEEP · Q/E turn · R restart', 1244, 788, 14, '#9fc3e0', 'right', 600);
}

export function drawBanner(ctx, title, sub, color) {
  ctx.fillStyle = 'rgba(8,24,40,0.72)'; rr(ctx, 300, 300, 680, 190, 22); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = color; rr(ctx, 300, 300, 680, 190, 22); ctx.stroke();
  text(ctx, title, 640, 366, 46, '#ffffff', 'center', 900);
  text(ctx, sub, 640, 424, 19, '#cfe6f7', 'center', 700);
}
