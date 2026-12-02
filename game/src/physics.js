import { getProgressFromFinish, getStartingGridSlot, queryTrackSurface, TOTAL_LAPS } from './tracks.js';
import { getVehicleById, RIVAL_ROSTER } from './vehicles.js';

export function createRaceRoster(track, playerVehicleId) {
  const playerSpec = getVehicleById(playerVehicleId);
  const racers = [];

  // Player starts P4 on the 6-car staggered grid for immediate overtakes and close action
  const gridPlan = [
    { isPlayer: false, rival: RIVAL_ROSTER[0] },
    { isPlayer: false, rival: RIVAL_ROSTER[1] },
    { isPlayer: false, rival: RIVAL_ROSTER[2] },
    { isPlayer: true, spec: playerSpec },
    { isPlayer: false, rival: RIVAL_ROSTER[3] },
    { isPlayer: false, rival: RIVAL_ROSTER[4] },
  ];

  gridPlan.forEach((entry, slotIndex) => {
    const slot = getStartingGridSlot(track, slotIndex);
    const spec = entry.isPlayer ? entry.spec : getVehicleById(entry.rival.vehicleId);
    const livery = entry.isPlayer ? spec.livery : entry.rival.livery;

    racers.push({
      id: entry.isPlayer ? 'player' : `ai-${slotIndex}`,
      isPlayer: entry.isPlayer,
      driver: entry.isPlayer ? 'YOU' : entry.rival.driver,
      shortName: entry.isPlayer ? 'YOU' : entry.rival.shortName,
      vehicleId: spec.id,
      vehicleName: spec.name,
      silhouette: spec.silhouette,
      length: spec.length,
      width: spec.width,
      radius: spec.width * 0.64,
      physics: spec.physics,
      livery,
      aiProfile: entry.isPlayer ? null : entry.rival,

      x: slot.x,
      y: slot.y,
      vx: 0,
      vy: 0,
      angle: slot.angle,
      angularVel: 0,
      steerAngle: 0,
      speed: 0,
      forwardSpeed: 0,
      lateralSpeed: 0,
      slipRatio: 0,
      isDrifting: false,
      isBraking: false,
      isBoosting: false,
      boostCharge: 0.35,
      drafting: 0,
      draftTargetId: null,
      launchRpm: 0,
      launchBonusTimer: 0,
      scrapeFlash: 0,

      // Track state & lap progression
      sampleIndex: slot.sampleIndex,
      s: slot.s,
      lateral: slot.lateral,
      surface: 'asphalt',
      progress: getProgressFromFinish(track, slot.s),
      prevProgress: getProgressFromFinish(track, slot.s),
      lap: 1,
      sectorsPassed: 0,
      totalProgress: -60 - slotIndex * 20,
      lapStartTime: 0,
      lastLapTime: null,
      bestLapTime: null,
      lapTimes: [],
      finished: false,
      finishTime: null,
      position: slotIndex + 1,
      apexCooldown: 0,
      aiLaneOffset: entry.isPlayer ? 0 : entry.rival.preferredLane * track.roadHalfWidth,
      aiTargetLane: entry.isPlayer ? 0 : entry.rival.preferredLane * track.roadHalfWidth,
    });
  });

  return racers;
}

export function stepCountdownRev(car, controls, dt) {
  const targetRpm = controls.throttle > 0.1 ? 0.96 : 0.16;
  const rate = controls.throttle > 0.1 ? 1.85 : 2.4;
  car.launchRpm += (targetRpm - car.launchRpm) * Math.min(1, dt * rate);
  car.isBraking = controls.brake > 0.2;
  car.steerAngle = controls.steer * 0.42;
}

export function applyLaunchImpulse(car, track) {
  const sweetSpot = car.launchRpm >= 0.62 && car.launchRpm <= 0.9;
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  if (car.isPlayer && sweetSpot) {
    car.vx = fx * 155;
    car.vy = fy * 155;
    car.boostCharge = Math.min(1, car.boostCharge + 0.25);
    car.launchBonusTimer = 0.7;
    return 'perfect';
  }
  const impulse = car.isPlayer ? (car.launchRpm > 0.35 ? 85 : 42) : 78 + (car.aiProfile?.skill ?? 0.96) * 38;
  car.vx = fx * impulse;
  car.vy = fy * impulse;
  car.s = queryTrackSurface(track, car.x, car.y, car.sampleIndex).s;
  return 'standard';
}

export function stepCarPhysics(car, controls, track, raceTime, dt, events) {
  const p = car.physics;
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const rx = -fy;
  const ry = fx;

  let vForward = car.vx * fx + car.vy * fy;
  let vLateral = car.vx * rx + car.vy * ry;

  const surfaceInfo = queryTrackSurface(track, car.x, car.y, car.sampleIndex);
  car.sampleIndex = surfaceInfo.sampleIndex;
  car.surface = surfaceInfo.surface;
  car.lateral = surfaceInfo.lateral;
  car.s = surfaceInfo.s;

  const throttle = Math.max(0, Math.min(1, controls.throttle || 0));
  const brake = Math.max(0, Math.min(1, controls.brake || 0));
  const steer = Math.max(-1, Math.min(1, controls.steer || 0));
  const handbrake = Boolean(controls.drift);
  const wantBoost = Boolean(controls.boost) && car.boostCharge > 0.08 && throttle > 0.2;

  car.isBraking = brake > 0.18 && vForward > 25;
  car.isBoosting = wantBoost || car.launchBonusTimer > 0;
  if (car.launchBonusTimer > 0) car.launchBonusTimer = Math.max(0, car.launchBonusTimer - dt);
  if (car.apexCooldown > 0) car.apexCooldown = Math.max(0, car.apexCooldown - dt);
  if (car.scrapeFlash > 0) car.scrapeFlash = Math.max(0, car.scrapeFlash - dt * 3.5);

  // Surface grip and drag modifiers
  let gripMult = 1.0;
  let dragCoeff = 0.00072;
  let maxSpeedMult = 1.0;

  if (car.surface === 'curb') {
    gripMult = 0.93;
    dragCoeff = 0.00086;
  } else if (car.surface === 'gravel') {
    gripMult = 0.56;
    dragCoeff = 0.0036;
    maxSpeedMult = 0.64;
  }

  // Slipstream draft + boost bonuses
  const draftBonus = car.drafting * 0.095;
  const boostSpeedAdd = wantBoost ? p.boostPower : car.launchBonusTimer > 0 ? 75 : 0;
  const effectiveMaxSpeed = p.maxSpeed * maxSpeedMult * (1 + draftBonus) + boostSpeedAdd;

  if (wantBoost) {
    car.boostCharge = Math.max(0, car.boostCharge - p.boostDrain * dt);
  } else {
    car.boostCharge = Math.min(1, car.boostCharge + 0.035 * dt);
  }

  // Acceleration and braking along car forward axis
  if (throttle > 0) {
    const speedFrac = Math.max(0, vForward / Math.max(1, effectiveMaxSpeed));
    const torqueCurve = 1.18 - 0.52 * speedFrac * speedFrac;
    const boostAccel = wantBoost ? 230 : car.launchBonusTimer > 0 ? 150 : 0;
    vForward += (throttle * p.accel * torqueCurve + boostAccel) * dt;
  }

  if (brake > 0) {
    if (vForward > 12) {
      vForward -= brake * p.brakePower * gripMult * dt;
      if (vForward < 0) vForward = 0;
    } else {
      vForward -= brake * p.accel * 0.45 * dt;
      if (vForward < -p.reverseSpeed) vForward = -p.reverseSpeed;
    }
  }

  // Aerodynamic + rolling resistance
  const aeroDrag = vForward * Math.abs(vForward) * dragCoeff;
  const rollDrag = vForward * (car.surface === 'gravel' ? 1.45 : 0.28);
  vForward -= (aeroDrag + rollDrag) * dt;

  // Steering dynamics: rewards early braking (trail-braking crisp turn-in vs high-speed understeer)
  const absSpeed = Math.abs(vForward);
  const speedNorm = Math.min(1, absSpeed / p.maxSpeed);
  const minSteerSpeed = Math.min(1, absSpeed / 58);

  // Overspeed understeer penalty when charging corners at full throttle without braking
  const overspeedUndersteer = !handbrake && throttle > 0.6 && brake < 0.1 && speedNorm > 0.78
    ? 1 - (speedNorm - 0.78) * 0.95
    : 1.0;

  // Trail-braking reward: light-to-medium braking before apex sharpens front bite
  const trailBrakeBonus = brake > 0.15 && brake < 0.9 && absSpeed > 130 ? 1.16 : 1.0;
  const driftSteerBonus = handbrake && absSpeed > 150 ? 1.24 : 1.0;
  const reverseSign = vForward >= -5 ? 1 : -1;

  const targetYawRate =
    steer *
    p.steerRate *
    minSteerSpeed *
    overspeedUndersteer *
    trailBrakeBonus *
    driftSteerBonus *
    reverseSign;

  car.angularVel += (targetYawRate - car.angularVel) * Math.min(1, dt * 13);
  car.angle += car.angularVel * dt;
  car.steerAngle += (steer * 0.46 - car.steerAngle) * Math.min(1, dt * 16);

  // Re-project velocity onto new heading to create natural tire slip
  const nfx = Math.cos(car.angle);
  const nfy = Math.sin(car.angle);
  const nrx = -nfy;
  const nry = nfx;

  // Convert back to world before applying new heading grip
  const preWorldVx = fx * vForward + rx * vLateral;
  const preWorldVy = fy * vForward + ry * vLateral;

  vForward = preWorldVx * nfx + preWorldVy * nfy;
  vLateral = preWorldVx * nrx + preWorldVy * nry;

  // Traction circle: drifting lowers lateral grip smoothly while charging boost
  const slipping = handbrake || Math.abs(vLateral) > 78;
  const baseGrip = handbrake ? p.driftGrip : p.lateralGrip;
  const effectiveGrip = baseGrip * gripMult * (overspeedUndersteer < 0.92 ? 0.72 : 1.0);
  vLateral *= Math.exp(-effectiveGrip * dt);

  // Slight forward scrub during big slides so straight braking beats reckless sliding
  const slideMag = Math.abs(vLateral);
  if (slideMag > 40) {
    vForward -= slideMag * (handbrake ? 0.24 : 0.18) * dt;
  }

  car.slipRatio = Math.min(1, slideMag / 165);
  car.isDrifting = absSpeed > 165 && (handbrake || slideMag > 68) && car.surface !== 'gravel';

  if (car.isDrifting) {
    car.boostCharge = Math.min(1, car.boostCharge + p.driftBoostRate * (0.4 + car.slipRatio) * dt);
  }

  // Clamp top speed smoothly
  if (vForward > effectiveMaxSpeed) {
    vForward += (effectiveMaxSpeed - vForward) * Math.min(1, dt * 4.5);
  }

  car.vx = nfx * vForward + nrx * vLateral;
  car.vy = nfy * vForward + nry * vLateral;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.forwardSpeed = vForward;
  car.lateralSpeed = vLateral;
  car.speed = Math.hypot(car.vx, car.vy);

  // Wall barrier resolution with realistic scrape spark feedback
  const afterInfo = queryTrackSurface(track, car.x, car.y, car.sampleIndex);
  car.sampleIndex = afterInfo.sampleIndex;
  car.surface = afterInfo.surface;
  car.lateral = afterInfo.lateral;
  car.s = afterInfo.s;

  const wallLimit = afterInfo.maxWallOffset - car.width * 0.45;
  if (Math.abs(afterInfo.lateral) > wallLimit) {
    const sign = Math.sign(afterInfo.lateral) || 1;
    const pen = Math.abs(afterInfo.lateral) - wallLimit;
    car.x -= afterInfo.sample.nx * sign * pen;
    car.y -= afterInfo.sample.ny * sign * pen;
    car.lateral = sign * wallLimit;

    // Reflect outward velocity component and scrub speed along the wall
    const outVel = car.vx * afterInfo.sample.nx * sign + car.vy * afterInfo.sample.ny * sign;
    if (outVel > 0) {
      car.vx -= afterInfo.sample.nx * sign * outVel * 1.32;
      car.vy -= afterInfo.sample.ny * sign * outVel * 1.32;
      car.vx *= 0.88;
      car.vy *= 0.88;
      if (outVel > 24 || car.speed > 130) {
        car.scrapeFlash = 1.0;
        events.push({
          type: 'scrape',
          car,
          x: car.x + afterInfo.sample.nx * sign * (car.width * 0.45),
          y: car.y + afterInfo.sample.ny * sign * (car.width * 0.45),
          intensity: Math.min(1, (outVel + car.speed * 0.25) / 220),
        });
      }
    }
  }

  // Reward clean corner apexes (early braking + inside line near high-curvature apex)
  if (
    car.isPlayer &&
    car.apexCooldown <= 0 &&
    Math.abs(afterInfo.sample.curvature) > 0.0026 &&
    car.surface !== 'gravel' &&
    car.speed > 170
  ) {
    const apexSign = afterInfo.sample.curvature > 0 ? 1 : -1;
    const onInside = afterInfo.lateral * apexSign > track.roadHalfWidth * 0.25;
    if (onInside && Math.abs(afterInfo.lateral) <= track.roadHalfWidth + 10) {
      car.boostCharge = Math.min(1, car.boostCharge + 0.18);
      car.apexCooldown = 2.6;
      events.push({
        type: 'apex',
        car,
        x: car.x,
        y: car.y,
      });
    }
  }

  // Lap & sector checkpoint progression
  const prevProg = car.progress;
  const currProg = getProgressFromFinish(track, car.s);
  car.prevProgress = prevProg;
  car.progress = currProg;

  const q1 = track.totalLength * 0.25;
  const q2 = track.totalLength * 0.5;
  const q3 = track.totalLength * 0.75;

  if (car.sectorsPassed === 0 && currProg > q1 && currProg < q2) {
    car.sectorsPassed = 1;
  } else if (car.sectorsPassed === 1 && currProg > q2 && currProg < q3) {
    car.sectorsPassed = 2;
  } else if (car.sectorsPassed === 2 && currProg > q3) {
    car.sectorsPassed = 3;
  }

  // Detect authentic forward finish-line crossing (wrapped from near end back past 0)
  const crossedForward = prevProg > track.totalLength * 0.78 && currProg < track.totalLength * 0.22;
  if (crossedForward && car.sectorsPassed >= 3 && !car.finished) {
    const lapDuration = raceTime - car.lapStartTime;
    car.lastLapTime = lapDuration;
    car.lapTimes.push(lapDuration);
    const isBest = car.bestLapTime === null || lapDuration < car.bestLapTime;
    if (isBest) car.bestLapTime = lapDuration;
    car.lapStartTime = raceTime;
    car.sectorsPassed = 0;

    if (car.lap >= TOTAL_LAPS) {
      car.finished = true;
      car.finishTime = raceTime;
      events.push({ type: 'finish', car, lapDuration, isBest });
    } else {
      car.lap += 1;
      events.push({
        type: 'lap',
        car,
        lap: car.lap,
        lapDuration,
        isBest,
      });
    }
  }

  // Continuous total progress for accurate live race position sorting
  const lapIndex = car.finished ? TOTAL_LAPS : car.lap - 1;
  // Before passing sector 1 while sitting slightly behind start line on lap 1, keep negative progress
  let effectiveLapProg = currProg;
  if (car.lap === 1 && car.sectorsPassed === 0 && currProg > track.totalLength * 0.8) {
    effectiveLapProg = currProg - track.totalLength;
  }
  car.totalProgress = lapIndex * track.totalLength + effectiveLapProg;
}

export function resolveCarCollisionsAndDrafting(racers, track, dt, events) {
  // Reset drafting
  for (const car of racers) {
    car.drafting = Math.max(0, car.drafting - dt * 2.8);
    car.draftTargetId = null;
  }

  for (let i = 0; i < racers.length; i++) {
    const a = racers[i];
    for (let j = i + 1; j < racers.length; j++) {
      const b = racers[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius + 5;

      // Elastic car-to-car collision & metallic scrape sparks
      if (dist > 0.001 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minDist - dist;
        const totalMass = a.physics.mass + b.physics.mass;
        const ratioA = b.physics.mass / totalMass;
        const ratioB = a.physics.mass / totalMass;

        a.x -= nx * overlap * ratioA;
        a.y -= ny * overlap * ratioA;
        b.x += nx * overlap * ratioB;
        b.y += ny * overlap * ratioB;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const velAlongNormal = rvx * nx + rvy * ny;

        if (velAlongNormal < 0) {
          const restitution = 0.42;
          const jImpulse = (-(1 + restitution) * velAlongNormal) / (1 / a.physics.mass + 1 / b.physics.mass);
          a.vx -= (jImpulse / a.physics.mass) * nx;
          a.vy -= (jImpulse / a.physics.mass) * ny;
          b.vx += (jImpulse / b.physics.mass) * nx;
          b.vy += (jImpulse / b.physics.mass) * ny;

          const impact = Math.abs(velAlongNormal);
          if (impact > 18) {
            a.scrapeFlash = 1.0;
            b.scrapeFlash = 1.0;
            events.push({
              type: 'collision',
              carA: a,
              carB: b,
              x: (a.x + b.x) * 0.5,
              y: (a.y + b.y) * 0.5,
              intensity: Math.min(1, impact / 180),
            });
          }
        }
      }

      // Slipstream drafting check
      if (dist > 48 && dist < 245) {
        checkSlipstream(a, b, dx, dy, dist, dt);
        checkSlipstream(b, a, -dx, -dy, dist, dt);
      }
    }
  }

  // Sort standings (finished racers ordered by finishTime, racing cars by totalProgress)
  const sorted = [...racers].sort((a, b) => {
    if (a.finished && b.finished) return (a.finishTime ?? 0) - (b.finishTime ?? 0);
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });

  sorted.forEach((car, index) => {
    car.position = index + 1;
  });

  return sorted;
}

function checkSlipstream(follower, leader, dx, dy, dist, dt) {
  if (follower.speed < 240 || leader.speed < 200) return;
  const fx = Math.cos(follower.angle);
  const fy = Math.sin(follower.angle);
  const forwardDot = (dx * fx + dy * fy) / dist;
  if (forwardDot > 0.94) {
    const lateralErr = Math.abs(-dx * fy + dy * fx);
    if (lateralErr < 26) {
      follower.drafting = Math.min(1, follower.drafting + dt * 2.2);
      follower.draftTargetId = leader.id;
    }
  }
}
