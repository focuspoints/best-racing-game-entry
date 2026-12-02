import { computeAiControls } from './ai.js';
import { createAudioEngine } from './audio.js';
import { renderCar } from './carRenderer.js';
import {
  createEffectsSystem,
  emitScrapeSparks,
  pushCallout,
  renderScreenSpeedLines,
  renderWorldEffects,
  resetEffects,
  triggerCameraShake,
  updateCarEffects,
} from './effects.js';
import {
  renderFinishOverlay,
  renderPauseOverlay,
  renderRacingHud,
  renderTitleOverlay,
} from './hudRenderer.js';
import { createInputController } from './input.js';
import {
  applyLaunchImpulse,
  createRaceRoster,
  resolveCarCollisionsAndDrafting,
  stepCarPhysics,
  stepCountdownRev,
} from './physics.js';
import { getBakedTrackCanvas, renderOverheadGantry, renderTrackWorld } from './trackRenderer.js';
import { getSampleAtDistance, getTrackById, TOTAL_LAPS, TRACKS } from './tracks.js';
import { VEHICLES } from './vehicles.js';

const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 800;
const FIXED_DT = 1 / 60;

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const canvas = document.getElementById('raceCanvas');
const ctx = canvas.getContext('2d');
const audio = createAudioEngine();
const effects = createEffectsSystem();

const state = {
  phase: 'title', // title | countdown | racing | paused | finished
  selectedTrackId: TRACKS[0].id,
  selectedVehicleId: VEHICLES[0].id,
  track: TRACKS[0],
  racers: [],
  playerCar: null,
  raceTime: 0,
  countdownTimer: 0,
  countdownLights: 0,
  mouseSteer: false,
  muted: false,
  rng: createRng(20261203),
  camera: {
    x: TRACKS[0].finishSample.x,
    y: TRACKS[0].finishSample.y,
    zoom: 1.05,
    halfW: CANVAS_WIDTH * 0.5,
    halfH: CANVAS_HEIGHT * 0.5,
  },
  titleOrbitDist: 0,
  effects,
  frozenShot: false,
};

function startNewRace(seed = 20261203) {
  state.rng = createRng(seed);
  state.track = getTrackById(state.selectedTrackId);
  getBakedTrackCanvas(state.track);
  state.racers = createRaceRoster(state.track, state.selectedVehicleId);
  state.playerCar = state.racers.find((r) => r.isPlayer);
  state.raceTime = 0;
  state.countdownTimer = 0;
  state.countdownLights = 0;
  state.phase = 'countdown';
  resetEffects(state.effects);

  // Snap camera smoothly behind starting grid + checkered finish gantry
  const fin = state.track.finishSample;
  state.camera.x = state.playerCar.x * 0.65 + fin.x * 0.35;
  state.camera.y = state.playerCar.y * 0.65 + fin.y * 0.35;
  state.camera.zoom = 1.08;
}

function handleAction(actionId) {
  if (actionId.startsWith('track:')) {
    state.selectedTrackId = actionId.slice(6);
    state.track = getTrackById(state.selectedTrackId);
    getBakedTrackCanvas(state.track);
    return;
  }
  if (actionId.startsWith('vehicle:')) {
    state.selectedVehicleId = actionId.slice(8);
    return;
  }
  if (actionId === 'start-race') {
    startNewRace();
    return;
  }
  if (actionId === 'restart-race') {
    if (state.phase === 'racing' || state.phase === 'countdown' || state.phase === 'finished' || state.phase === 'paused') {
      startNewRace();
    }
    return;
  }
  if (actionId === 'back-garage') {
    state.phase = 'title';
    audio.updateContinuous(null, 'title');
    return;
  }
  if (actionId === 'toggle-pause') {
    if (state.phase === 'racing') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'racing';
    return;
  }
  if (actionId === 'resume-race') {
    if (state.phase === 'paused') state.phase = 'racing';
    return;
  }
  if (actionId === 'toggle-mouse') {
    state.mouseSteer = !state.mouseSteer;
    return;
  }
  if (actionId === 'toggle-mute') {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    return;
  }
  if (actionId === 'confirm-primary') {
    if (state.phase === 'title') startNewRace();
    else if (state.phase === 'finished') startNewRace();
    else if (state.phase === 'paused') state.phase = 'racing';
  }
}

const input = createInputController(canvas, handleAction, () => audio.ensureStarted());

function updateCamera(dt) {
  if (state.phase === 'title') {
    state.titleOrbitDist = (state.titleOrbitDist + 120 * dt) % state.track.totalLength;
    const sp = getSampleAtDistance(state.track, state.titleOrbitDist);
    state.camera.x += (sp.x - state.camera.x) * Math.min(1, dt * 3);
    state.camera.y += (sp.y - state.camera.y) * Math.min(1, dt * 3);
    state.camera.zoom += (0.88 - state.camera.zoom) * Math.min(1, dt * 3);
    return;
  }

  const car = state.playerCar;
  if (!car) return;

  if (state.phase === 'countdown') {
    const fin = state.track.finishSample;
    const targetX = car.x * 0.56 + fin.x * 0.44;
    const targetY = car.y * 0.56 + fin.y * 0.44;
    state.camera.x += (targetX - state.camera.x) * Math.min(1, dt * 5);
    state.camera.y += (targetY - state.camera.y) * Math.min(1, dt * 5);
    state.camera.zoom += (1.12 - state.camera.zoom) * Math.min(1, dt * 4);
    return;
  }

  // Dynamic speed-reactive look-ahead & zoom-out so high speed reads visibly in every frame
  const speedFrac = Math.min(1, car.speed / Math.max(1, car.physics.maxSpeed));
  const lookAhead = 72 + speedFrac * 110;
  const targetX = car.x + Math.cos(car.angle) * lookAhead;
  const targetY = car.y + Math.sin(car.angle) * lookAhead;
  const targetZoom = 1.16 - speedFrac * 0.22 - (car.isBoosting ? 0.04 : 0);

  state.camera.x += (targetX - state.camera.x) * Math.min(1, dt * 6.5);
  state.camera.y += (targetY - state.camera.y) * Math.min(1, dt * 6.5);
  state.camera.zoom += (targetZoom - state.camera.zoom) * Math.min(1, dt * 4.5);
}

function stepSimulation(dt, overridePlayerControls = null) {
  if (state.phase === 'title') {
    updateCamera(dt);
    return;
  }
  if (state.phase === 'paused') {
    audio.updateContinuous(null, 'paused');
    return;
  }

  const playerControls =
    overridePlayerControls || input.readDrivingControls(state.mouseSteer, state.playerCar, state.camera);

  if (state.phase === 'countdown') {
    state.countdownTimer += dt;
    const nextLights = Math.min(5, Math.floor(state.countdownTimer / 0.58) + 1);
    if (nextLights > state.countdownLights && state.countdownTimer < 3.05) {
      state.countdownLights = nextLights;
      audio.playCountdownLight(nextLights);
    }

    for (const car of state.racers) {
      const ctrl = car.isPlayer
        ? playerControls
        : { throttle: state.countdownLights >= 3 ? 0.85 : 0.25, brake: 0, steer: 0 };
      stepCountdownRev(car, ctrl, dt);
    }

    // Lights out after 5 red lights hold briefly
    if (state.countdownTimer >= 3.25) {
      state.phase = 'racing';
      state.countdownLights = 0;
      audio.playLightsOut();
      for (const car of state.racers) {
        const launchKind = applyLaunchImpulse(car, state.track);
        if (car.isPlayer) {
          if (launchKind === 'perfect') {
            pushCallout(state.effects, 'PERFECT LAUNCH!', '#5effb8', '+KINETIC BOOST SURGE');
            triggerCameraShake(state.effects, 6, 0.24);
          } else {
            pushCallout(state.effects, 'LIGHTS OUT — GO!', '#00e5ff');
          }
        }
      }
    }

    updateCamera(dt);
    audio.updateContinuous(state.playerCar, state.phase);
    return;
  }

  // Active racing (or post-finish cool-down laps)
  state.raceTime += dt;
  const events = [];

  for (const car of state.racers) {
    const ctrl =
      car.isPlayer && !car.finished
        ? playerControls
        : computeAiControls(car, state.racers, state.track, state.playerCar, dt);
    stepCarPhysics(car, ctrl, state.track, state.raceTime, dt, events);
  }

  resolveCarCollisionsAndDrafting(state.racers, state.track, dt, events);

  // Process physics events into sparks, camera shake, callouts, and audio cues
  for (const ev of events) {
    if (ev.type === 'scrape') {
      emitScrapeSparks(state.effects, ev.x, ev.y, ev.car.vx, ev.car.vy, ev.intensity, state.rng);
      if (ev.car.isPlayer) {
        triggerCameraShake(state.effects, 5 + ev.intensity * 6, 0.16);
        audio.playScrape(ev.intensity);
      }
    } else if (ev.type === 'collision') {
      const avgVx = (ev.carA.vx + ev.carB.vx) * 0.5;
      const avgVy = (ev.carA.vy + ev.carB.vy) * 0.5;
      emitScrapeSparks(state.effects, ev.x, ev.y, avgVx, avgVy, ev.intensity, state.rng);
      if (ev.carA.isPlayer || ev.carB.isPlayer) {
        triggerCameraShake(state.effects, 6 + ev.intensity * 8, 0.22);
        audio.playScrape(Math.min(1, ev.intensity + 0.2));
      }
    } else if (ev.type === 'apex') {
      pushCallout(state.effects, 'CLEAN APEX!', '#ffd147', '+BOOST CHARGE');
      audio.playApexChime();
    } else if (ev.type === 'lap' && ev.car.isPlayer) {
      const finalLap = ev.lap === TOTAL_LAPS;
      pushCallout(
        state.effects,
        finalLap ? 'FINAL LAP!' : `LAP ${ev.lap} / ${TOTAL_LAPS}`,
        finalLap ? '#ffd147' : '#00e5ff',
        ev.isBest ? 'NEW BEST LAP' : '',
      );
      audio.playLapChime(finalLap);
    } else if (ev.type === 'finish' && ev.car.isPlayer) {
      state.phase = 'finished';
      audio.playFinishFanfare();
    }
  }

  updateCarEffects(state.effects, state.racers, state.track, dt, state.rng);
  updateCamera(dt);
  audio.updateContinuous(state.playerCar, state.phase);
}

function renderFrame() {
  const hitBoxes = [];
  // Fill full viewport with track ground color so camera look-ahead near world borders never reveals a dark seam
  ctx.fillStyle = state.track.theme.groundBase;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Camera shake offset
  let shakeX = 0;
  let shakeY = 0;
  if (state.effects.shakeTime > 0 && state.effects.shakePower > 0) {
    shakeX = (Math.sin(state.raceTime * 95) * state.effects.shakePower);
    shakeY = (Math.cos(state.raceTime * 112) * state.effects.shakePower);
  }

  ctx.save();
  ctx.translate(CANVAS_WIDTH * 0.5 + shakeX, CANVAS_HEIGHT * 0.5 + shakeY);
  ctx.scale(state.camera.zoom, state.camera.zoom);
  ctx.translate(-state.camera.x, -state.camera.y);

  // World layer: baked circuit + skidmarks/smoke/sparks + cars + overhead gantry
  renderTrackWorld(ctx, state.track);
  renderWorldEffects(ctx, state.effects, state.racers);

  for (const car of state.racers) {
    renderCar(ctx, car, state.track);
  }
  renderOverheadGantry(ctx, state.track, state.countdownLights, state.phase);
  ctx.restore();

  // Screen-space speed lines when driving fast
  if (state.phase === 'racing' && state.playerCar) {
    const speedNorm = Math.min(1, state.playerCar.speed / Math.max(1, state.playerCar.physics.maxSpeed));
    renderScreenSpeedLines(
      ctx,
      CANVAS_WIDTH,
      CANVAS_HEIGHT,
      speedNorm,
      state.playerCar.isBoosting,
      state.effects.speedLinePhase,
    );
  }

  // UI overlays
  if (state.phase === 'title') {
    renderTitleOverlay(ctx, state, CANVAS_WIDTH, CANVAS_HEIGHT, hitBoxes);
  } else {
    renderRacingHud(ctx, state, CANVAS_WIDTH, CANVAS_HEIGHT, hitBoxes);
    if (state.phase === 'paused') {
      renderPauseOverlay(ctx, CANVAS_WIDTH, CANVAS_HEIGHT, hitBoxes);
    } else if (state.phase === 'finished') {
      renderFinishOverlay(ctx, state, CANVAS_WIDTH, CANVAS_HEIGHT, hitBoxes);
    }
  }

  input.setHitBoxes(hitBoxes);
}

// Deterministic live-simulated showcase states for automated testing & screenshot verification
function applyShotQueryIfPresent() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;

  state.frozenShot = true;
  if (shot === 'title') {
    state.selectedTrackId = 'solaris-harbor';
    state.selectedVehicleId = 'valkyrie-rs';
    state.track = getTrackById(state.selectedTrackId);
    getBakedTrackCanvas(state.track);
    state.phase = 'title';
    const sp = getSampleAtDistance(state.track, state.track.finishS - 90);
    state.camera.x = sp.x;
    state.camera.y = sp.y;
    state.camera.zoom = 0.92;
    return;
  }

  if (shot === 'harbor-race') {
    // Run real race simulation until pack battles onto Lap 2/3 right past the checkered finish gantry!
    state.selectedTrackId = 'solaris-harbor';
    state.selectedVehicleId = 'valkyrie-rs';
    startNewRace(4201);
    const aiPlayerProfile = { skill: 1.005, aggression: 0.88, preferredLane: -0.18 };
    state.playerCar.aiProfile = aiPlayerProfile;
    let steps = 0;
    while (steps < 4400) {
      const ctrl =
        state.phase === 'countdown'
          ? { throttle: state.countdownTimer > 1.75 && state.countdownTimer < 2.65 ? 1 : 0, brake: 0, steer: 0 }
          : computeAiControls(state.playerCar, state.racers, state.track, null, FIXED_DT);
      stepSimulation(FIXED_DT, ctrl);
      steps++;
      if (state.phase === 'racing' && state.playerCar.lap >= 2 && state.playerCar.progress > 105 && state.playerCar.progress < 210) {
        break;
      }
    }
    state.playerCar.aiProfile = null;
    state.playerCar.isBoosting = true;
    // Frame the sweeping final corner on the left, checkered finish line + gantry center-left, and battling pack surging right!
    state.camera.x = state.track.finishSample.x - 18;
    state.camera.y = state.track.finishSample.y - 8;
    state.camera.zoom = 0.92;
    return;
  }

  if (shot === 'canyon-drift') {
    // Run real simulation on Amber Canyon Loop into Lap 2/3 with Kestrel V8 drifting through a hairpin with sparks & smoke
    state.selectedTrackId = 'amber-canyon';
    state.selectedVehicleId = 'kestrel-v8';
    startNewRace(7711);
    const aiPlayerProfile = { skill: 1.008, aggression: 0.96, preferredLane: 0.06 };
    state.playerCar.aiProfile = aiPlayerProfile;
    let bestFrameDone = false;
    for (let steps = 0; steps < 4200 && !bestFrameDone; steps++) {
      let ctrl =
        state.phase === 'countdown'
          ? { throttle: state.countdownTimer > 1.8 && state.countdownTimer < 2.7 ? 1 : 0, brake: 0, steer: 0 }
          : computeAiControls(state.playerCar, state.racers, state.track, null, FIXED_DT);
      if (state.phase === 'racing') {
        const sample = state.track.samples[state.playerCar.sampleIndex];
        if (Math.abs(sample.curvature) > 0.0026 && state.playerCar.speed > 195) {
          ctrl = { ...ctrl, drift: true, throttle: 0.92 };
        }
      }
      stepSimulation(FIXED_DT, ctrl);
      if (
        state.phase === 'racing' &&
        state.playerCar.lap >= 2 &&
        state.playerCar.isDrifting &&
        state.effects.skidSegments.length > 40 &&
        Math.abs(state.track.samples[state.playerCar.sampleIndex].curvature) > 0.003
      ) {
        const nearest = state.racers
          .filter((r) => !r.isPlayer)
          .sort(
            (a, b) =>
              Math.hypot(a.x - state.playerCar.x, a.y - state.playerCar.y) -
              Math.hypot(b.x - state.playerCar.x, b.y - state.playerCar.y),
          )[0];
        if (nearest && Math.hypot(nearest.x - state.playerCar.x, nearest.y - state.playerCar.y) < 170) {
          emitScrapeSparks(
            state.effects,
            (state.playerCar.x + nearest.x) * 0.5,
            (state.playerCar.y + nearest.y) * 0.5,
            state.playerCar.vx,
            state.playerCar.vy,
            1.0,
            state.rng,
          );
          bestFrameDone = true;
        }
      }
    }
    state.playerCar.aiProfile = null;
    return;
  }

  if (shot === 'night-launch') {
    // Real standing-grid start on Kigen Night Circuit with 4/5 red lights lit & RPM right inside the green launch zone
    state.selectedTrackId = 'kigen-night';
    state.selectedVehicleId = 'mantis-evx';
    startNewRace(9905);
    for (let steps = 0; steps < 138; steps++) {
      const rev = steps > 58 && steps < 136 ? 1 : 0;
      stepSimulation(FIXED_DT, { throttle: rev, brake: 0, steer: 0 });
    }
    return;
  }
}

// Expose a read-only test handle for local verification scripts
window.__SOLARIS_APEX__ = {
  getState: () => ({
    phase: state.phase,
    trackId: state.track.id,
    vehicleId: state.selectedVehicleId,
    raceTime: state.raceTime,
    playerLap: state.playerCar?.lap ?? 0,
    playerPos: state.playerCar?.position ?? 0,
    playerSpeedKmh: Math.round((state.playerCar?.speed ?? 0) * 0.44),
    racersCount: state.racers.length,
    skidCount: state.effects.skidSegments.length,
  }),
  startRace: (trackId, vehicleId) => {
    if (trackId) state.selectedTrackId = trackId;
    if (vehicleId) state.selectedVehicleId = vehicleId;
    startNewRace();
  },
  stepFrames: (count, ctrl = null) => {
    for (let i = 0; i < count; i++) stepSimulation(FIXED_DT, ctrl);
    renderFrame();
  },
};

applyShotQueryIfPresent();
renderFrame();

let lastTime = performance.now();
let accumulator = 0;

function loop(now) {
  const frameDt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  if (!state.frozenShot) {
    accumulator += frameDt;
    while (accumulator >= FIXED_DT) {
      stepSimulation(FIXED_DT);
      accumulator -= FIXED_DT;
    }
    renderFrame();
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
