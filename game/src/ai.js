// The AI skip: reads the house, calls guard / draw / take-out, and throws with human error.
import { CENTRE_Y, HOUSE_X, HACK_X, clamp, dist } from './config.js';
import { weightFor, shotStone } from './physics.js';

function aimAt(tx, ty, spin, powerBoost = 0) {
  // Compensate for curl: start the stone on the opposite side of the target.
  const travel = tx - HACK_X;
  const curlDrift = spin * clamp(travel * 0.034, 8, 32);
  const aimY = ty - curlDrift;
  const angle = Math.atan2(aimY - CENTRE_Y, travel);
  const power = weightFor(tx, powerBoost);
  return { angle, power, spin };
}

export function planAiShot(state, rand) {
  const stones = state.stones.filter(s => !s.out);
  const shot = shotStone(stones);
  const mine = stones.filter(s => s.team === 1);
  const theirs = stones.filter(s => s.team === 0);
  const guards = stones.filter(s => s.x > 700 && s.x < HOUSE_X - 120 && Math.abs(s.y - CENTRE_Y) < 90);
  const lastStone = state.thrown[1] === state.perEnd - 1;
  let call, plan;
  if (shot && shot.team === 0 && (lastStone || dist(shot.x, shot.y, HOUSE_X, CENTRE_Y) < 70)) {
    call = 'TAKE-OUT';
    plan = aimAt(shot.x, shot.y, shot.y >= CENTRE_Y ? 1 : -1, 300); // hit weight, drive it out
  } else if (shot && shot.team === 1 && guards.length === 0 && mine.length >= 1 && !lastStone) {
    call = 'GUARD';
    plan = aimAt(HOUSE_X - 205, CENTRE_Y + (rand() - 0.5) * 40, rand() < 0.5 ? 1 : -1);
  } else if (theirs.length && !shot && guards.length && rand() < 0.5) {
    call = 'DRAW AROUND';
    const side = guards[0].y >= CENTRE_Y ? -1 : 1;
    plan = aimAt(HOUSE_X - 30, CENTRE_Y + side * 62, side);
  } else {
    call = lastStone ? 'HAMMER DRAW' : 'DRAW';
    const off = (rand() - 0.5) * 56;
    plan = aimAt(HOUSE_X + (rand() - 0.5) * 40, CENTRE_Y + off, off >= 0 ? -1 : 1);
  }
  // Human error: line and weight wobble, a touch worse under hammer pressure.
  const wobble = lastStone ? 1.25 : 1;
  plan.angle += (rand() - 0.5) * 0.016 * wobble;
  plan.power *= 1 + (rand() - 0.5) * 0.055 * wobble;
  return { ...plan, call };
}
