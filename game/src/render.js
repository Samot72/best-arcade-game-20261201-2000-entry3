// Canvas painting for Comet Courier: starfield, a glowing arena wall, diamond cargo pods,
// round crimson hunters, and a triangular drone with a flame trail while dashing. The HUD
// follows the classic arcade layout — score centred up top, ships counted in the top-left
// corner, wave and delivery progress top-right, chain and dash meter along the bottom.
import { COLOURS, DRONE, FIELD, TYPEFACE } from './config.js';

export const VIEW_TITLE = 'title';
export const VIEW_PLAY = 'play';
export const VIEW_PAUSED = 'paused';
export const VIEW_OVER = 'over';

function scoreText(value) {
  return String(Math.max(0, Math.floor(value))).padStart(7, '0');
}

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const starfield = [];
  for (let index = 0; index < 90; index += 1) {
    starfield.push({ x: (index * 137.5) % FIELD.width, y: (index * 89.3) % FIELD.height, size: (index % 3) + 1 });
  }

  function currentScale() {
    const fit = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(FIELD.width * fit * ratio);
    canvas.height = Math.round(FIELD.height * fit * ratio);
    return fit * ratio;
  }

  function paintDrone(drone) {
    const flicker = drone.graceLeft > 0 && Math.floor(drone.graceLeft * 12) % 2 === 0;
    ctx.save();
    ctx.translate(drone.x, drone.y);
    ctx.rotate(Math.atan2(drone.noseY, drone.noseX));
    if (drone.dashLeft > 0) {
      ctx.fillStyle = COLOURS.flame;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(-drone.radius - 26, -7);
      ctx.lineTo(-drone.radius - 4, 0);
      ctx.lineTo(-drone.radius - 26, 7);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = flicker ? COLOURS.dash : COLOURS.drone;
    ctx.beginPath();
    ctx.moveTo(drone.radius + 6, 0);
    ctx.lineTo(-drone.radius, -drone.radius + 3);
    ctx.lineTo(-drone.radius + 6, 0);
    ctx.lineTo(-drone.radius, drone.radius - 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLOURS.space;
    ctx.beginPath();
    ctx.arc(2, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function paintPod(pod) {
    const pulse = 1 + Math.sin(pod.phase) * 0.18;
    const half = (pod.radius * pulse) / 1.4;
    ctx.save();
    ctx.translate(pod.x, pod.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = COLOURS.pod;
    ctx.fillRect(-half, -half, half * 2, half * 2);
    ctx.fillStyle = COLOURS.podCore;
    const inner = half / 2.2;
    ctx.fillRect(-inner, -inner, inner * 2, inner * 2);
    ctx.restore();
  }

  function paintHunter(hunter) {
    ctx.fillStyle = COLOURS.hunter;
    ctx.beginPath();
    ctx.arc(hunter.x, hunter.y, hunter.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.hunterCore;
    ctx.beginPath();
    ctx.arc(hunter.x, hunter.y, hunter.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  function paintHud(state, best) {
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.ink;
    ctx.font = `700 30px ${TYPEFACE}`;
    ctx.fillText(scoreText(state.score), FIELD.width / 2, 44);
    ctx.font = `600 15px ${TYPEFACE}`;
    ctx.fillStyle = COLOURS.faded;
    ctx.fillText(`BEST ${scoreText(Math.max(best, state.score))}`, FIELD.width / 2, 68);

    ctx.textAlign = 'left';
    ctx.fillStyle = COLOURS.ink;
    ctx.font = `700 20px ${TYPEFACE}`;
    ctx.fillText(`SHIPS ${state.lives}`, 40, 42);
    ctx.fillStyle = COLOURS.drone;
    for (let index = 0; index < state.lives; index += 1) {
      const x = 52 + index * 26;
      ctx.beginPath();
      ctx.moveTo(x + 9, 58);
      ctx.lineTo(x, 70);
      ctx.lineTo(x + 18, 70);
      ctx.closePath();
      ctx.fill();
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = COLOURS.ink;
    ctx.font = `700 20px ${TYPEFACE}`;
    ctx.fillText(`WAVE ${String(state.wave).padStart(2, '0')}`, FIELD.width - 40, 42);
    ctx.font = `600 15px ${TYPEFACE}`;
    ctx.fillStyle = COLOURS.faded;
    ctx.fillText(`DELIVERED ${state.delivered}/${state.quota}`, FIELD.width - 40, 66);

    ctx.textAlign = 'left';
    ctx.font = `700 19px ${TYPEFACE}`;
    ctx.fillStyle = state.chain > 1 ? COLOURS.pod : COLOURS.faded;
    ctx.fillText(state.chain > 1 ? `CHAIN x${state.chain}` : 'CHAIN x1', 40, FIELD.height - 24);

    const drone = state.drone;
    const ready = drone.rechargeLeft <= 0;
    const meterWidth = 220;
    ctx.fillStyle = COLOURS.panel;
    ctx.fillRect(FIELD.width / 2 - meterWidth / 2, FIELD.height - 40, meterWidth, 14);
    ctx.fillStyle = ready ? COLOURS.dash : COLOURS.border;
    const filled = ready ? meterWidth : meterWidth * (1 - drone.rechargeLeft / DRONE.dashRecharge);
    ctx.fillRect(FIELD.width / 2 - meterWidth / 2, FIELD.height - 40, Math.max(0, filled), 14);
    ctx.fillStyle = COLOURS.faded;
    ctx.font = `600 13px ${TYPEFACE}`;
    ctx.textAlign = 'center';
    ctx.fillText(ready ? 'DASH READY - SPACE' : 'DASH CHARGING', FIELD.width / 2, FIELD.height - 48);
  }

  function paintOverlay(lines) {
    ctx.fillStyle = 'rgba(5, 8, 24, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    let y = 250;
    for (const line of lines) {
      ctx.fillStyle = line.colour || COLOURS.ink;
      ctx.font = `${line.heavy ? '800' : '600'} ${line.size || 24}px ${TYPEFACE}`;
      ctx.fillText(line.text, FIELD.width / 2, y);
      y += (line.size || 24) + 18;
    }
  }

  function draw(state, view, best) {
    const scale = currentScale();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = COLOURS.space;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = COLOURS.star;
    for (const star of starfield) ctx.fillRect(star.x, star.y, star.size, star.size);
    ctx.fillStyle = COLOURS.floor;
    ctx.fillRect(FIELD.wall, FIELD.wall, FIELD.width - FIELD.wall * 2, FIELD.height - FIELD.wall * 2);
    ctx.strokeStyle = COLOURS.border;
    ctx.lineWidth = 3;
    ctx.strokeRect(FIELD.wall, FIELD.wall, FIELD.width - FIELD.wall * 2, FIELD.height - FIELD.wall * 2);

    for (const pod of state.pods) paintPod(pod);
    for (const hunter of state.hunters) paintHunter(hunter);
    for (const spark of state.sparks) {
      ctx.fillStyle = spark.flavour === 2 ? COLOURS.hunter : spark.flavour === 3 ? COLOURS.alarm : COLOURS.pod;
      ctx.globalAlpha = Math.max(0, spark.life * 2);
      ctx.fillRect(spark.x - 3, spark.y - 3, 6, 6);
      ctx.globalAlpha = 1;
    }
    paintDrone(state.drone);
    paintHud(state, best);

    if (view === VIEW_TITLE) {
      paintOverlay([
        { text: 'COMET COURIER', size: 64, heavy: true, colour: COLOURS.drone },
        { text: 'Deliver the glowing pods. Dodge the crimson hunters.', size: 23 },
        { text: 'Chain quick pickups for x8 points - dash THROUGH a hunter to wreck it.', size: 23, colour: COLOURS.podCore },
        { text: 'WASD / arrows to fly - SPACE to dash - P to pause - M to mute', size: 20, colour: COLOURS.faded },
        { text: 'Press SPACE or click to launch', size: 26, heavy: true, colour: COLOURS.dash },
      ]);
    } else if (view === VIEW_PAUSED) {
      paintOverlay([
        { text: 'PAUSED', size: 52, heavy: true },
        { text: 'Press P or SPACE to resume', size: 22, colour: COLOURS.faded },
      ]);
    } else if (view === VIEW_OVER) {
      paintOverlay([
        { text: 'DELIVERY FAILED', size: 54, heavy: true, colour: COLOURS.alarm },
        { text: `FINAL SCORE ${scoreText(state.score)}`, size: 30, heavy: true },
        { text: `WAVE REACHED ${state.wave} - HUNTERS WRECKED ${state.wrecks}`, size: 22 },
        { text: state.score >= best && state.score > 0 ? 'NEW BEST!' : `BEST ${scoreText(best)}`, size: 22, colour: COLOURS.drone },
        { text: 'Press SPACE or click to fly again', size: 24, heavy: true, colour: COLOURS.dash },
      ]);
    }
  }

  return { draw };
}
