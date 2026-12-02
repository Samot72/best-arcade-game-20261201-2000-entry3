// Entry point and main loop for Comet Courier. Each frame drains input actions, advances the
// world in fixed 1/60 s steps (catching up after slow frames, capped so a hidden tab does not
// fast-forward), and paints. Views: title, play, paused, game over. Query parameters:
// ?seed=N pins the arena layout; ?shot=title|play|wave|over stages a screenshot scene and
// sets window.__shotReady after the second paint.
import { BEST_KEY, START_LIVES, STEP } from './config.js';
import { makeRandom } from './random.js';
import { EV_HIT, EV_OVER, EV_PICKUP, EV_WAVE, EV_WRECK, makeWorld } from './world.js';
import { ACT_CONFIRM, ACT_DASH, ACT_MUTE, ACT_PAUSE, makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { VIEW_OVER, VIEW_PAUSED, VIEW_PLAY, VIEW_TITLE, makeRenderer } from './render.js';
import { stageShot } from './shots.js';

const FRAME_CAP = 0.25;

const query = new URLSearchParams(window.location.search);
const shotName = query.get('shot');
const seedParam = Number.parseInt(query.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const world = makeWorld(makeRandom(seed));
const renderer = makeRenderer(canvas);
const audio = makeAudio();

function loadBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function storeBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage may be unavailable; the best score then survives only for this visit.
  }
}

function runShotScene(name) {
  const scene = stageShot(name, world);
  let paints = 0;
  function paint() {
    renderer.draw(world.state, scene.view, scene.best);
    paints += 1;
    if (paints < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runLiveGame() {
  const input = makeInput(canvas);
  let view = VIEW_TITLE;
  let best = loadBest();
  let accumulator = 0;
  let previous = performance.now();

  function announce(message) {
    statusLine.textContent = message;
  }

  function beginRun() {
    world.reset();
    accumulator = 0;
    view = VIEW_PLAY;
    announce(`Playing. ${START_LIVES} ships. Wave 1.`);
  }

  function finishRun() {
    view = VIEW_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      storeBest(best);
    }
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.drainActions();
    if (actions & ACT_MUTE) audio.flipMute();
    if (actions & ACT_CONFIRM && (view === VIEW_TITLE || view === VIEW_OVER)) beginRun();
    else if (actions & ACT_PAUSE && view === VIEW_PLAY) {
      view = VIEW_PAUSED;
      announce('Paused.');
    } else if (actions & (ACT_PAUSE | ACT_CONFIRM) && view === VIEW_PAUSED) {
      view = VIEW_PLAY;
      announce('Playing.');
    }
    if (actions & ACT_DASH && view === VIEW_PLAY) world.tryDash();
  }

  function advance() {
    if (view === VIEW_TITLE) {
      world.step(STEP, { x: 0, y: 0 }, true);
      return;
    }
    const events = world.step(STEP, input.heading(), false);
    if (events & EV_PICKUP) audio.collected(world.state.chain);
    if (events & EV_WRECK) audio.wrecked();
    if (events & EV_WAVE) audio.waveCleared();
    if (events & EV_OVER) {
      audio.damaged();
      finishRun();
    } else if (events & EV_HIT) {
      audio.damaged();
      announce(world.state.lives === 1 ? 'Hit. 1 ship left.' : `Hit. ${world.state.lives} ships left.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - previous) / 1000, FRAME_CAP);
    previous = now;
    handleActions();
    if (view === VIEW_TITLE || view === VIEW_PLAY) {
      while (accumulator >= STEP && (view === VIEW_TITLE || view === VIEW_PLAY)) {
        advance();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, view, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && view === VIEW_PLAY) {
      view = VIEW_PAUSED;
      announce('Paused.');
    }
  });

  announce('Comet Courier. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shotName) runShotScene(shotName);
else runLiveGame();
