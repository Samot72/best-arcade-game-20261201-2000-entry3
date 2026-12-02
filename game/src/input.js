// Player input: held movement keys (WASD or arrows), plus edge-triggered action bits for
// confirm, pause, dash and mute that the main loop drains once per frame. Clicking the canvas
// confirms and also counts as a dash press while playing.

export const ACT_CONFIRM = 1;
export const ACT_PAUSE = 2;
export const ACT_DASH = 4;
export const ACT_MUTE = 8;

const ARROWS = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
};

export function makeInput(canvas) {
  const down = new Set();
  let queued = 0;

  window.addEventListener('keydown', (event) => {
    if (ARROWS[event.code]) {
      down.add(event.code);
      event.preventDefault();
    } else if (event.code === 'Space') {
      queued |= ACT_CONFIRM | ACT_DASH;
      event.preventDefault();
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      queued |= ACT_DASH;
    } else if (event.code === 'Enter') {
      queued |= ACT_CONFIRM;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      queued |= ACT_PAUSE;
    } else if (event.code === 'KeyM') {
      queued |= ACT_MUTE;
    }
  });
  window.addEventListener('keyup', (event) => down.delete(event.code));
  canvas.addEventListener('pointerdown', () => { queued |= ACT_CONFIRM | ACT_DASH; });

  /** Held movement as {x, y} with each component in -1, 0, 1. */
  function heading() {
    let x = 0;
    let y = 0;
    for (const code of down) {
      const vector = ARROWS[code];
      if (vector) { x += vector[0]; y += vector[1]; }
    }
    return { x: Math.sign(x), y: Math.sign(y) };
  }

  function drainActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  return { heading, drainActions };
}
