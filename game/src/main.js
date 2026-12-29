// Button or Bust: an 8-end curling match against an AI skip.
// You call the shot, set line / weight / turn, deliver, then sweep to bend the line.
import { W, H, CENTRE_Y, HACK_X, HOUSE_X, STONES_PER_END, TOTAL_ENDS, TEAMS, SHOT_CALLS, clamp, dist } from './config.js';
import { makeStone, stepPhysics, anyMoving, applyHogRule, predictPath, shotStone } from './physics.js';
import { planAiShot } from './ai.js';
import { drawSheet, drawTrail, drawStone, drawSweepers, drawAim, drawHud, drawControls, drawBanner } from './render.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const scene = params.get('scene') || '';

let seed = 20261228;
function rand() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }

const state = {
  phase: 'aim',            // aim | sliding | aiWait | endScore | matchEnd
  end: 1, totalEnds: TOTAL_ENDS, perEnd: STONES_PER_END,
  hammer: 0, turn: 1, thrown: [0, 0], score: [0, 0], ends: [],
  stones: [], delivered: null, sweeping: false,
  angle: 0, power: 0.62, spin: 1, call: 'draw',
  message: '', banner: null, timer: 0, muted: false, aiCall: '',
};
let audio = null;
function beep(freq, dur, gain = 0.05, type = 'sine') {
  if (state.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* sound is optional */ }
}

function throwOrder() {
  // Non-hammer throws first, hammer throws last: alternate, hammer team closes.
  const first = 1 - state.hammer;
  const order = [];
  for (let i = 0; i < state.perEnd; i++) order.push(first, state.hammer);
  return order;
}
function nextTurn() {
  const total = state.thrown[0] + state.thrown[1];
  if (total >= state.perEnd * 2) return scoreEnd();
  state.turn = throwOrder()[total];
  state.delivered = null; state.sweeping = false;
  if (state.turn === 1) {
    state.phase = 'aiWait'; state.timer = 0.9;
    const plan = planAiShot(state, rand);
    state.aiPlan = plan; state.aiCall = plan.call;
    state.message = `AI skip calls ${plan.call}…`;
  } else {
    state.phase = 'aim';
    const shot = shotStone(state.stones);
    state.message = shot
      ? (shot.team === 0 ? 'You hold shot rock — guard it or draw another in.' : 'AI holds shot rock — take it out or draw around.')
      : 'House is open — draw to the button.';
    setCall(state.call, true);
  }
}
function setCall(id, keepAngle = false) {
  const c = SHOT_CALLS.find(s => s.id === id) || SHOT_CALLS[1];
  state.call = c.id; state.power = c.power;
  if (!keepAngle) {
    const shot = shotStone(state.stones);
    if (c.id === 'takeout' && shot && shot.team === 1) {
      state.spin = shot.y >= CENTRE_Y ? 1 : -1;
      state.angle = Math.atan2(shot.y - state.spin * 16 - CENTRE_Y, shot.x - HACK_X);
    } else if (c.id === 'guard') {
      state.angle = Math.atan2(-state.spin * 18, HOUSE_X - 205 - HACK_X);
    } else {
      state.angle = Math.atan2(-state.spin * 30, HOUSE_X - HACK_X);
    }
  }
}
function deliver(team, angle, powerPx, spin) {
  const s = makeStone(team, HACK_X, CENTRE_Y);
  s.vx = Math.cos(angle) * powerPx; s.vy = Math.sin(angle) * powerPx;
  s.spin = spin; s.delivered = true; s.hitSomething = false;
  state.stones.push(s); state.delivered = s;
  state.thrown[team]++; state.phase = 'sliding';
  beep(220, 0.12, 0.04, 'triangle');
}
function powerToPx(p) { return 170 + p * 260; } // draw weight lands on the button, take-out weight drives through

function scoreEnd() {
  const inHouse = state.stones.filter(s => !s.out && dist(s.x, s.y, HOUSE_X, CENTRE_Y) <= 132 + 7)
    .sort((a, b) => dist(a.x, a.y, HOUSE_X, CENTRE_Y) - dist(b.x, b.y, HOUSE_X, CENTRE_Y));
  let pts = [0, 0];
  if (inHouse.length) {
    const winner = inHouse[0].team;
    const bestOther = inHouse.find(s => s.team !== winner);
    const limit = bestOther ? dist(bestOther.x, bestOther.y, HOUSE_X, CENTRE_Y) : 1e9;
    pts[winner] = inHouse.filter(s => s.team === winner && dist(s.x, s.y, HOUSE_X, CENTRE_Y) < limit).length;
  }
  state.ends[state.end - 1] = pts;
  state.score[0] += pts[0]; state.score[1] += pts[1];
  const blank = pts[0] === 0 && pts[1] === 0;
  if (!blank) state.hammer = pts[0] > 0 ? 1 : 0; // scored-on team gets hammer; blank keeps it
  state.phase = 'endScore'; state.timer = 3.4;
  state.banner = {
    title: blank ? `END ${state.end}: BLANKED` : `END ${state.end}: ${TEAMS[pts[0] ? 0 : 1].name} +${Math.max(pts[0], pts[1])}`,
    sub: `Score ${state.score[0]}–${state.score[1]} · 🔨 hammer to ${TEAMS[state.hammer].name} next end`,
    color: blank ? '#9fc3e0' : TEAMS[pts[0] ? 0 : 1].main,
  };
  state.message = 'Only the team closest to the button scores — one point per stone inside the rival best.';
  beep(blank ? 330 : 660, 0.25, 0.06, 'triangle');
}
function startEnd() {
  state.stones = []; state.thrown = [0, 0]; state.banner = null; state.delivered = null;
  nextTurn();
}
function restartMatch() {
  state.end = 1; state.score = [0, 0]; state.ends = []; state.hammer = 0; seed = 20261228;
  startEnd();
}

// ---- input: mouse aims, keys fine-tune, hold to sweep ----
const keys = {};
addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key === ' ') { e.preventDefault(); if (state.phase === 'aim') deliver(0, state.angle, powerToPx(state.power), state.spin); }
  if (e.key === '1') setCall('guard');
  if (e.key === '2') setCall('draw');
  if (e.key === '3') setCall('takeout');
  if (e.key.toLowerCase() === 'q') { state.spin = -1; setCall(state.call); }
  if (e.key.toLowerCase() === 'e') { state.spin = 1; setCall(state.call); }
  if (e.key.toLowerCase() === 'm') state.muted = !state.muted;
  if (e.key.toLowerCase() === 'r') restartMatch();
  if (e.key === 'Enter' && state.phase === 'matchEnd') restartMatch();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
let mouseDown = false;
canvas.addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  if (state.phase === 'aim' && x > HACK_X + 60) {
    state.angle = clamp(Math.atan2(y - CENTRE_Y, x - HACK_X), -0.22, 0.22);
  }
});
canvas.addEventListener('pointerdown', e => {
  mouseDown = true;
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  if (y > 714 && y < 778) {
    SHOT_CALLS.forEach((c, i) => { if (x > 36 + i * 168 && x < 192 + i * 168) setCall(c.id); });
  } else if (state.phase === 'aim' && x > HACK_X + 60) {
    state.power = clamp((x - 300) / 820, 0.25, 1);
  }
});
addEventListener('pointerup', () => { mouseDown = false; });

function update(dt) {
  if (state.phase === 'aim') {
    if (keys['arrowleft']) state.angle -= 0.35 * dt;
    if (keys['arrowright']) state.angle += 0.35 * dt;
    if (keys['arrowup']) state.power = clamp(state.power + 0.35 * dt, 0.2, 1);
    if (keys['arrowdown']) state.power = clamp(state.power - 0.35 * dt, 0.2, 1);
    state.angle = clamp(state.angle, -0.24, 0.24);
  }
  state.sweeping = state.phase === 'sliding' && state.delivered && state.delivered.team === 0 && (keys['s'] || mouseDown);
  if (state.phase === 'aiWait') {
    state.timer -= dt;
    if (state.timer <= 0) deliver(1, state.aiPlan.angle, state.aiPlan.power, state.aiPlan.spin);
  }
  if (state.phase === 'sliding') {
    const events = [];
    const steps = 3;
    for (let i = 0; i < steps; i++) stepPhysics(state.stones, dt / steps, state.sweeping, events);
    for (const ev of events) {
      if (ev.type === 'hit') beep(90 + Math.min(160, ev.power), 0.09, 0.09, 'square');
      if (ev.type === 'out') state.message = 'Stone out of play — through the house or off the sheet.';
    }
    if (!anyMoving(state.stones)) {
      const hogged = applyHogRule(state.delivered, []);
      if (hogged) state.message = 'Hogged! Stopped short of the far hog line — stone removed.';
      const shot = shotStone(state.stones);
      if (!hogged && shot) state.message = `${TEAMS[shot.team].name} holds shot rock, ${Math.round(dist(shot.x, shot.y, HOUSE_X, CENTRE_Y))}px from the button.`;
      nextTurn();
    }
  }
  if (state.phase === 'endScore') {
    state.timer -= dt;
    if (state.timer <= 0) {
      state.banner = null;
      if (state.end >= state.totalEnds) {
        state.phase = 'matchEnd';
        const won = state.score[0] > state.score[1], tied = state.score[0] === state.score[1];
        state.banner = {
          title: tied ? 'MATCH TIED' : won ? '🏆 YOU WIN THE MATCH' : 'AI SKIP WINS',
          sub: `Final ${state.score[0]}–${state.score[1]} over ${state.totalEnds} ends · press ENTER to play again`,
          color: won ? '#2e9e5b' : '#f2b705',
        };
      } else { state.end++; startEnd(); }
    }
  }
}

function draw(t) {
  ctx.fillStyle = '#0b1c2c'; ctx.fillRect(0, 0, W, H);
  drawSheet(ctx, t);
  drawTrail(ctx, state.delivered);
  const shot = shotStone(state.stones);
  for (const s of state.stones) drawStone(ctx, s, shot === s);
  if (state.phase === 'sliding') drawSweepers(ctx, state.delivered, state.sweeping, t);
  if (state.phase === 'aim') drawAim(ctx, state, predictPath(state.angle, powerToPx(state.power), state.spin));
  drawHud(ctx, state);
  drawControls(ctx, state);
  if (state.banner) drawBanner(ctx, state.banner.title, state.banner.sub, state.banner.color);
}

// ---- staged scenes for screenshots: real game state, frozen mid-action ----
function place(team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y); s.angle = angle; state.stones.push(s); return s;
}
function stageScene(name) {
  state.score = [4, 3]; state.ends = [[2, 0], [0, 1], [1, 0], [0, 2], [1, 0]];
  if (name === 'cover') {
    // End 6, hammer in hand: your last stone curling in, sweepers scrubbing, house crowded.
    state.end = 6; state.hammer = 0; state.thrown = [6, 6]; state.phase = 'sliding'; state.call = 'draw'; state.power = 0.64;
    place(1, HOUSE_X - 8, CENTRE_Y - 30); place(0, HOUSE_X + 34, CENTRE_Y + 22);
    place(1, HOUSE_X - 58, CENTRE_Y + 48); place(0, HOUSE_X - 96, CENTRE_Y - 66);
    place(1, HOUSE_X + 78, CENTRE_Y - 58); place(0, HOUSE_X - 190, CENTRE_Y + 12); // guard
    place(1, HOUSE_X - 215, CENTRE_Y - 74); place(0, HOUSE_X + 112, CENTRE_Y + 64);
    const s = place(0, 742, CENTRE_Y + 96, 1.2);
    s.vx = 235; s.vy = -38; s.spin = 1; s.delivered = true; state.delivered = s; state.sweeping = true;
    for (let i = 0; i < 46; i++) {
      const f = i / 46;
      s.trail.push({ x: 300 + f * 442, y: CENTRE_Y - 58 + f * 154 - Math.sin(f * 2.6) * 26, swept: f > 0.45 });
    }
    state.message = 'HAMMER LAST STONE — sweep it around the guard!';
  } else if (name === 'aim') {
    state.end = 3; state.hammer = 1; state.thrown = [2, 3]; state.phase = 'aim'; state.turn = 0;
    state.score = [2, 1]; state.ends = [[2, 0], [0, 1]];
    place(1, HOUSE_X - 16, CENTRE_Y + 18); place(0, HOUSE_X + 52, CENTRE_Y - 40);
    place(1, HOUSE_X - 196, CENTRE_Y - 8); place(0, HOUSE_X - 88, CENTRE_Y + 72);
    place(1, HOUSE_X + 96, CENTRE_Y + 58);
    state.spin = 1; setCall('draw');
    state.message = 'Call the shot: dotted line is the curl path — Q/E flips the turn.';
  } else if (name === 'takeout') {
    state.end = 7; state.hammer = 1; state.thrown = [5, 5]; state.phase = 'sliding';
    state.score = [5, 5]; state.ends = [[2, 0], [0, 1], [1, 0], [0, 2], [1, 0], [1, 2]];
    state.call = 'takeout'; state.power = 0.9;
    place(1, HOUSE_X - 4, CENTRE_Y - 6); place(0, HOUSE_X + 66, CENTRE_Y + 44);
    place(1, HOUSE_X - 70, CENTRE_Y + 62); place(0, HOUSE_X - 178, CENTRE_Y - 30);
    place(1, HOUSE_X + 104, CENTRE_Y - 70);
    const s = place(0, HOUSE_X - 148, CENTRE_Y - 26, 2.1);
    s.vx = 330; s.vy = 44; s.spin = -1; s.delivered = true; state.delivered = s; state.sweeping = false;
    for (let i = 0; i < 40; i++) { const f = i / 40; s.trail.push({ x: 330 + f * 554, y: CENTRE_Y + 66 - f * 92, swept: false }); }
    state.message = 'TAKE-OUT WEIGHT — hit their shot rock square and roll to the button!';
  } else if (name === 'score') {
    state.end = 8; state.hammer = 0; state.thrown = [6, 6]; state.phase = 'endScore';
    state.score = [7, 5]; state.ends = [[2, 0], [0, 1], [1, 0], [0, 2], [1, 0], [1, 2], [0, 0], [2, 0]];
    place(0, HOUSE_X - 6, CENTRE_Y - 14); place(0, HOUSE_X + 38, CENTRE_Y + 30);
    place(1, HOUSE_X - 64, CENTRE_Y + 52); place(1, HOUSE_X + 88, CENTRE_Y - 66);
    place(0, HOUSE_X - 196, CENTRE_Y + 6); place(1, HOUSE_X - 104, CENTRE_Y - 84);
    state.banner = { title: '🏆 YOU WIN 7–5', sub: 'End 8: two red inside the yellow best — hammer draw did it', color: '#2e9e5b' };
    state.message = 'Closest team scores: count every stone nearer than the rival best.';
  }
}

if (scene) { stageScene(scene); draw(1.25); }
else {
  restartMatch();
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    update(dt); draw(now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
