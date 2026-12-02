// The rules of Comet Courier, kept free of any drawing or browser calls. A drone crosses a
// walled arena gathering cargo pods while crimson hunters steer after it. Quick successive
// pickups raise a chain multiplier; a dash grants a brief burst of speed during which the
// drone is untouchable and wrecks any hunter it passes through, paying a bonus scaled by the
// chain — so the dangerous line scores best. Deliver each wave's quota of pods to advance;
// waves raise hunter speed and the quota, and add hunters up to a cap.
import { DRONE, FIELD, HUNTER, POD, START_LIVES, WAVES } from './config.js';
import { pickPoint } from './random.js';

export const EV_PICKUP = 1;
export const EV_HIT = 2;
export const EV_OVER = 4;
export const EV_WRECK = 8;
export const EV_WAVE = 16;

function squaredDistance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function makeWorld(roll) {
  const drone = {
    x: FIELD.width / 2, y: FIELD.height / 2, radius: DRONE.radius,
    dashLeft: 0, rechargeLeft: 0, graceLeft: 0, noseX: 1, noseY: 0,
  };
  const pods = [];
  const hunters = [];
  const sparks = [];
  const state = {
    drone, pods, hunters, sparks,
    score: 0, lives: START_LIVES, wave: 1, clock: 0,
    chain: 0, chainLeft: 0, delivered: 0, wrecks: 0, quota: POD.firstQuota,
  };

  function dropPod() {
    let spot = pickPoint(roll, FIELD.width, FIELD.height, 95);
    for (let attempt = 0; attempt < 8 && squaredDistance(spot.x, spot.y, drone.x, drone.y) < 120 * 120; attempt += 1) {
      spot = pickPoint(roll, FIELD.width, FIELD.height, 95);
    }
    pods.push({ x: spot.x, y: spot.y, radius: POD.radius, phase: roll() * Math.PI * 2 });
  }

  function releaseHunter() {
    // Hunters arrive from whichever corner is farthest from the drone: deaths stay readable.
    const corners = [
      { x: FIELD.wall + 34, y: FIELD.wall + 34 },
      { x: FIELD.width - FIELD.wall - 34, y: FIELD.wall + 34 },
      { x: FIELD.wall + 34, y: FIELD.height - FIELD.wall - 34 },
      { x: FIELD.width - FIELD.wall - 34, y: FIELD.height - FIELD.wall - 34 },
    ];
    corners.sort((a, b) => squaredDistance(b.x, b.y, drone.x, drone.y) - squaredDistance(a.x, a.y, drone.x, drone.y));
    const entry = corners[0];
    const angle = roll() * Math.PI * 2;
    hunters.push({ x: entry.x, y: entry.y, radius: HUNTER.radius, vx: Math.cos(angle), vy: Math.sin(angle), sway: roll() * 10 });
  }

  function explode(x, y, count, flavour) {
    for (let index = 0; index < count; index += 1) {
      const angle = roll() * Math.PI * 2;
      const speed = 60 + roll() * 190;
      sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 0.45, flavour });
    }
  }

  function reset() {
    drone.x = FIELD.width / 2;
    drone.y = FIELD.height / 2;
    drone.dashLeft = 0;
    drone.rechargeLeft = 0;
    drone.graceLeft = 0;
    pods.length = 0;
    hunters.length = 0;
    sparks.length = 0;
    state.score = 0;
    state.lives = START_LIVES;
    state.wave = 1;
    state.clock = 0;
    state.chain = 0;
    state.chainLeft = 0;
    state.delivered = 0;
    state.wrecks = 0;
    state.quota = POD.firstQuota;
    dropPod();
    dropPod();
    releaseHunter();
    releaseHunter();
  }

  function tryDash() {
    if (drone.rechargeLeft > 0 || drone.dashLeft > 0) return;
    drone.dashLeft = DRONE.dashTime;
    drone.rechargeLeft = DRONE.dashRecharge;
  }

  /**
   * Advance one fixed step. `heading` is {x, y} with components in -1, 0, 1. In `harmless`
   * mode (the title backdrop) hunters wander but cannot touch the drone and nothing scores.
   * Returns the event bits that happened during the step.
   */
  function step(dt, heading, harmless) {
    let events = 0;
    state.clock += dt;
    if (state.chainLeft > 0) {
      state.chainLeft -= dt;
      if (state.chainLeft <= 0) state.chain = 0;
    }
    if (drone.dashLeft > 0) drone.dashLeft -= dt;
    if (drone.rechargeLeft > 0) drone.rechargeLeft -= dt;
    if (drone.graceLeft > 0) drone.graceLeft -= dt;

    const moving = heading.x !== 0 || heading.y !== 0;
    const length = Math.hypot(heading.x, heading.y) || 1;
    if (moving) {
      drone.noseX = heading.x / length;
      drone.noseY = heading.y / length;
    }
    const speed = drone.dashLeft > 0 ? DRONE.dashSpeed : DRONE.cruiseSpeed;
    if (moving) {
      drone.x += (heading.x / length) * speed * dt;
      drone.y += (heading.y / length) * speed * dt;
    }
    drone.x = Math.min(FIELD.width - FIELD.wall - drone.radius, Math.max(FIELD.wall + drone.radius, drone.x));
    drone.y = Math.min(FIELD.height - FIELD.wall - drone.radius, Math.max(FIELD.wall + drone.radius, drone.y));

    const hunterSpeed = HUNTER.firstSpeed + HUNTER.speedGainPerWave * (state.wave - 1);
    for (const hunter of hunters) {
      hunter.sway += dt * 3;
      const dx = drone.x - hunter.x;
      const dy = drone.y - hunter.y;
      const dist = Math.hypot(dx, dy) || 1;
      hunter.vx += (dx / dist - hunter.vx) * Math.min(1, HUNTER.steerRate * dt);
      hunter.vy += (dy / dist - hunter.vy) * Math.min(1, HUNTER.steerRate * dt);
      const vlen = Math.hypot(hunter.vx, hunter.vy) || 1;
      hunter.x += (hunter.vx / vlen) * hunterSpeed * dt;
      hunter.y += (hunter.vy / vlen) * hunterSpeed * dt + Math.sin(hunter.sway) * 12 * dt;
    }

    for (let index = sparks.length - 1; index >= 0; index -= 1) {
      const spark = sparks[index];
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.life -= dt;
      if (spark.life <= 0) sparks.splice(index, 1);
    }
    for (const pod of pods) pod.phase += dt * 4;

    if (harmless) return events;

    for (let index = pods.length - 1; index >= 0; index -= 1) {
      const pod = pods[index];
      if (squaredDistance(pod.x, pod.y, drone.x, drone.y) >= (pod.radius + drone.radius + 4) ** 2) continue;
      pods.splice(index, 1);
      state.chain = Math.min(POD.chainCap, state.chain + 1);
      state.chainLeft = POD.chainWindowSeconds;
      state.score += POD.basePoints * state.chain;
      state.delivered += 1;
      explode(pod.x, pod.y, 7, 1);
      events |= EV_PICKUP;
      if (state.delivered >= state.quota) {
        state.wave = Math.min(WAVES.maxWave, state.wave + 1);
        state.delivered = 0;
        state.quota = POD.firstQuota + state.wave;
        if (hunters.length < HUNTER.aliveCap) releaseHunter();
        events |= EV_WAVE;
      }
      dropPod();
    }

    for (let index = hunters.length - 1; index >= 0; index -= 1) {
      const hunter = hunters[index];
      if (squaredDistance(hunter.x, hunter.y, drone.x, drone.y) >= (hunter.radius + drone.radius) ** 2) continue;
      if (drone.dashLeft > 0) {
        hunters.splice(index, 1);
        state.score += HUNTER.wreckPoints * Math.max(1, state.chain);
        state.wrecks += 1;
        explode(hunter.x, hunter.y, 12, 2);
        events |= EV_WRECK;
        releaseHunter();
      } else if (drone.graceLeft <= 0) {
        state.lives -= 1;
        state.chain = 0;
        state.chainLeft = 0;
        drone.graceLeft = DRONE.graceTime;
        explode(drone.x, drone.y, 14, 3);
        events |= EV_HIT;
        if (state.lives === 0) {
          events |= EV_OVER;
          break;
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, tryDash };
}
