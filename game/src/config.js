// Sheet geometry, teams and tuning for Button or Bust (all units are canvas pixels).
export const W = 1280, H = 800;
export const SHEET = { x: 36, y: 148, w: 1208, h: 552 };
export const CENTRE_Y = 424;
export const HACK_X = 150;
export const HOUSE_X = 1032;
export const HOUSE_R = [132, 88, 46, 15];       // 12ft, 8ft, 4ft rings and the button
export const HOG_NEAR = 348, HOG_FAR = 812;     // hog lines
export const BACK_X = 1172, TEE_X = HOUSE_X;
export const STONE_R = 17;
export const STONES_PER_END = 6;
export const TOTAL_ENDS = 8;
export const FRICTION = 52;                     // px/s^2 on pebbled ice
export const SWEEP_FRICTION = 0.52;             // sweeping melts a film: far less drag
export const CURL_ACCEL = 6.5;                  // lateral accel at full turn, grows as stone slows
export const TEAMS = [
  { id: 0, name: 'YOU', club: 'LANTERN RED', main: '#d92b2b', dark: '#8f1414', light: '#ff7a6b' },
  { id: 1, name: 'AI SKIP', club: 'NORTHLIGHT', main: '#f2b705', dark: '#9a7200', light: '#ffe27a' },
];
export const SHOT_CALLS = [
  { id: 'guard', label: 'GUARD', power: 0.38, hint: 'sit in front of the house' },
  { id: 'draw', label: 'DRAW', power: 0.52, hint: 'curl onto the button' },
  { id: 'takeout', label: 'TAKE-OUT', power: 0.85, hint: 'blast their shot stone out' },
];
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
export function inHouse(s) { return dist(s.x, s.y, HOUSE_X, CENTRE_Y) <= HOUSE_R[0] + STONE_R * 0.4; }
