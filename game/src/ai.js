import { getSampleAtDistance } from './tracks.js';

export function computeAiControls(car, racers, track, playerCar, dt) {
  const profile = car.aiProfile;
  const p = car.physics;

  // Look ahead along the track proportional to current speed
  const lookAheadNear = 115 + car.speed * 0.28;
  const lookAheadBrake = 175 + car.speed * 0.56;
  const nearSample = getSampleAtDistance(track, car.s + lookAheadNear);
  const farSample = getSampleAtDistance(track, car.s + lookAheadBrake);
  const midSample = getSampleAtDistance(track, car.s + lookAheadBrake * 0.65);

  // Corner-apex target lane (hug inside of corners, return toward preferred lane on straights)
  const upcomingCurv =
    Math.abs(farSample.curvature) > Math.abs(nearSample.curvature)
      ? farSample.curvature
      : nearSample.curvature;

  let desiredLane = profile.preferredLane * track.roadHalfWidth;
  if (Math.abs(upcomingCurv) > 0.0014) {
    const insideSign = upcomingCurv > 0 ? 1 : -1;
    desiredLane = insideSign * track.roadHalfWidth * 0.54;
  }

  // Dynamic overtaking / traffic avoidance so the pack battles wheel-to-wheel cleanly
  let blockedAhead = false;
  for (const other of racers) {
    if (other === car) continue;
    let ds = other.s - car.s;
    if (ds < -track.totalLength * 0.5) ds += track.totalLength;
    if (ds > track.totalLength * 0.5) ds -= track.totalLength;
    if (ds > 14 && ds < 165) {
      const dLat = other.lateral - car.lateral;
      if (Math.abs(dLat) < 34) {
        blockedAhead = true;
        // Pick the clearer side of the track to overtake
        const passSide = other.lateral > 0 ? -1 : 1;
        desiredLane = passSide * track.roadHalfWidth * 0.62;
      }
    }
  }

  const maxLane = track.roadHalfWidth * 0.72;
  desiredLane = Math.max(-maxLane, Math.min(maxLane, desiredLane));
  car.aiLaneOffset += (desiredLane - car.aiLaneOffset) * Math.min(1, dt * 3.8);

  const targetX = nearSample.x + nearSample.nx * car.aiLaneOffset;
  const targetY = nearSample.y + nearSample.ny * car.aiLaneOffset;
  const desiredAngle = Math.atan2(targetY - car.y, targetX - car.x);

  let angleError = desiredAngle - car.angle;
  while (angleError > Math.PI) angleError -= Math.PI * 2;
  while (angleError < -Math.PI) angleError += Math.PI * 2;

  const steer = Math.max(-1, Math.min(1, angleError * 2.5));

  // Braking lookahead: respect curvature ahead so AI brakes early before hairpins
  const minRecSpeed = Math.min(
    nearSample.recommendedSpeed,
    midSample.recommendedSpeed,
    farSample.recommendedSpeed,
  );

  // Subtle competitive pack calibration keeps the field exciting without feeling artificial
  let paceFactor = profile.skill;
  if (playerCar && !car.finished) {
    const gap = car.totalProgress - playerCar.totalProgress;
    if (gap > 520) {
      paceFactor *= 0.945;
    } else if (gap < -420) {
      paceFactor *= 1.05;
    } else if (gap < -180) {
      paceFactor *= 1.022;
    }
  }

  const targetSpeed = p.maxSpeed * Math.min(1.03, minRecSpeed * 1.12 * paceFactor);
  let throttle = 1.0;
  let brake = 0.0;
  let drift = false;
  let boost = false;

  if (car.speed > targetSpeed + 26) {
    throttle = 0.0;
    brake = Math.min(1.0, (car.speed - targetSpeed) / 145);
  } else if (car.speed > targetSpeed - 10) {
    throttle = 0.58;
  }

  if (blockedAhead && Math.abs(angleError) < 0.25 && car.speed > 260) {
    throttle = Math.max(throttle, 0.85);
  }

  // Aggressive drivers kick a controlled drift through hairpins
  if (profile.aggression > 0.78 && Math.abs(angleError) > 0.42 && car.speed > 240 && minRecSpeed < 0.65) {
    drift = true;
  }

  // Deploy kinetic boost on straights when exiting corners cleanly
  if (
    !car.finished &&
    car.boostCharge > 0.72 &&
    Math.abs(upcomingCurv) < 0.0011 &&
    Math.abs(angleError) < 0.14 &&
    car.speed > 280
  ) {
    boost = true;
  }

  if (car.finished) {
    // Cool-down cruise after crossing checkered flag
    throttle = car.speed < 210 ? 0.45 : 0;
    brake = car.speed > 260 ? 0.35 : 0;
    boost = false;
    drift = false;
  }

  return { throttle, brake, steer, drift, boost };
}
