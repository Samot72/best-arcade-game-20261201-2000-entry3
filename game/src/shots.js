// Deterministic screenshot staging for ?shot=title|play|wave|over. Every scene runs the real
// simulation forward from a fresh world, driven by an autopilot that heads for the nearest
// pod, veers away from nearby hunters, and dashes when one is about to connect. The game-over
// scene uses a careless pilot that stops fleeing, so the hunters eventually catch it — the
// same seed always produces the same frame.
import { FIELD, STEP } from './config.js';
import { EV_OVER } from './world.js';
import { VIEW_OVER, VIEW_PLAY, VIEW_TITLE } from './render.js';

const TITLE_RUN = 4;
const PLAY_RUN = 18;
const WAVE_RUN = 55;
const OVER_LIMIT = 420;

function closestPod(state) {
  let chosen = null;
  let chosenDistance = Infinity;
  for (const pod of state.pods) {
    const dist = (pod.x - state.drone.x) ** 2 + (pod.y - state.drone.y) ** 2;
    if (dist < chosenDistance) { chosenDistance = dist; chosen = pod; }
  }
  return chosen;
}

function pilot(state, careless) {
  const drone = state.drone;
  let goalX = FIELD.width / 2;
  let goalY = FIELD.height / 2;
  const pod = closestPod(state);
  if (pod) { goalX = pod.x; goalY = pod.y; }
  let awayX = 0;
  let awayY = 0;
  let closestHunter = Infinity;
  for (const hunter of state.hunters) {
    const dx = drone.x - hunter.x;
    const dy = drone.y - hunter.y;
    const dist = Math.hypot(dx, dy) || 1;
    closestHunter = Math.min(closestHunter, dist);
    const senseRange = careless ? 40 : 150;
    if (dist < senseRange) {
      const weight = ((senseRange - dist) / senseRange) * 2.2;
      awayX += (dx / dist) * weight;
      awayY += (dy / dist) * weight;
    }
  }
  return {
    heading: {
      x: Math.sign((goalX - drone.x) / 60 + awayX),
      y: Math.sign((goalY - drone.y) / 60 + awayY),
    },
    dash: !careless && closestHunter < 46,
  };
}

/** Run `world` into the named scene and report which view to draw and the best score to show. */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'over') {
    for (let index = 0; index < TITLE_RUN / STEP; index += 1) {
      world.step(STEP, pilot(world.state, false).heading, true);
    }
    return { view: VIEW_TITLE, best: 0 };
  }
  const seconds = name === 'play' ? PLAY_RUN : name === 'wave' ? WAVE_RUN : OVER_LIMIT;
  const careless = name === 'over';
  for (let index = 0; index < seconds / STEP; index += 1) {
    const decision = pilot(world.state, careless);
    if (decision.dash) world.tryDash();
    if (world.step(STEP, decision.heading, false) & EV_OVER) break;
  }
  const finished = world.state.lives === 0;
  return { view: finished ? VIEW_OVER : VIEW_PLAY, best: world.state.score };
}
