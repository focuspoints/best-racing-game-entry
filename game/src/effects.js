export function createEffectsSystem() {
  return {
    particles: [],
    skidSegments: [],
    callouts: [],
    shakeTime: 0,
    shakePower: 0,
    speedLinePhase: 0,
    prevWheels: new Map(),
  };
}

export function resetEffects(fx) {
  fx.particles.length = 0;
  fx.skidSegments.length = 0;
  fx.callouts.length = 0;
  fx.shakeTime = 0;
  fx.shakePower = 0;
  fx.prevWheels.clear();
}

export function pushCallout(fx, text, color = '#ffffff', subtext = '') {
  fx.callouts.unshift({
    text,
    subtext,
    color,
    life: 1.85,
    maxLife: 1.85,
  });
  if (fx.callouts.length > 3) fx.callouts.pop();
}

export function triggerCameraShake(fx, power, duration = 0.22) {
  fx.shakePower = Math.max(fx.shakePower, power);
  fx.shakeTime = Math.max(fx.shakeTime, duration);
}

export function emitScrapeSparks(fx, x, y, vx, vy, intensity, rand) {
  const count = Math.round(16 + intensity * 22);
  for (let i = 0; i < count; i++) {
    const spread = (rand() - 0.5) * Math.PI * 1.45;
    const baseAngle = Math.atan2(-vy, -vx) + spread;
    const spd = 120 + rand() * 310 * (0.65 + intensity * 0.75);
    fx.particles.push({
      kind: 'spark',
      x: x + (rand() - 0.5) * 9,
      y: y + (rand() - 0.5) * 9,
      vx: Math.cos(baseAngle) * spd,
      vy: Math.sin(baseAngle) * spd,
      life: 0.26 + rand() * 0.32,
      maxLife: 0.58,
      size: 2.8 + rand() * 2.6,
      color: rand() > 0.45 ? '#fff3a1' : rand() > 0.25 ? '#ffc436' : '#ff6b2b',
    });
  }
}

export function updateCarEffects(fx, racers, track, dt, rand) {
  fx.speedLinePhase += dt * 16;
  if (fx.shakeTime > 0) {
    fx.shakeTime = Math.max(0, fx.shakeTime - dt);
    if (fx.shakeTime <= 0) fx.shakePower = 0;
  }

  for (const car of racers) {
    const cos = Math.cos(car.angle);
    const sin = Math.sin(car.angle);
    const halfLen = car.length * 0.34;
    const halfWid = car.width * 0.42;

    // Rear-left and rear-right tire contact positions
    const rlX = car.x - cos * halfLen - sin * halfWid;
    const rlY = car.y - sin * halfLen + cos * halfWid;
    const rrX = car.x - cos * halfLen + sin * halfWid;
    const rrY = car.y - sin * halfLen - cos * halfWid;

    const prev = fx.prevWheels.get(car.id);
    const leaveSkid =
      (car.isDrifting || (car.isBraking && car.speed > 260) || car.slipRatio > 0.42) &&
      car.surface !== 'gravel';

    if (leaveSkid && prev && Math.hypot(rlX - prev.rlX, rlY - prev.rlY) < 60) {
      const alpha = Math.min(0.62, 0.22 + car.slipRatio * 0.48);
      fx.skidSegments.push({
        x1: prev.rlX,
        y1: prev.rlY,
        x2: rlX,
        y2: rlY,
        alpha,
        width: car.silhouette === 'muscle' ? 4.4 : 3.4,
      });
      fx.skidSegments.push({
        x1: prev.rrX,
        y1: prev.rrY,
        x2: rrX,
        y2: rrY,
        alpha,
        width: car.silhouette === 'muscle' ? 4.4 : 3.4,
      });
      if (fx.skidSegments.length > 900) {
        fx.skidSegments.splice(0, fx.skidSegments.length - 900);
      }
    }
    fx.prevWheels.set(car.id, { rlX, rlY, rrX, rrY });

    // Tire smoke when drifting
    if (car.isDrifting && rand() < 0.72) {
      const isLeft = rand() > 0.5;
      const sx = isLeft ? rlX : rrX;
      const sy = isLeft ? rlY : rrY;
      fx.particles.push({
        kind: 'smoke',
        x: sx + (rand() - 0.5) * 4,
        y: sy + (rand() - 0.5) * 4,
        vx: -car.vx * 0.14 + (rand() - 0.5) * 28,
        vy: -car.vy * 0.14 + (rand() - 0.5) * 28,
        life: 0.48 + rand() * 0.32,
        maxLife: 0.8,
        size: 6 + rand() * 6,
        grow: 18,
        color: track.theme.type === 'night' ? '#b8d7f5' : '#f1f3f5',
      });
    }

    // Gravel dust spray when running wide off the asphalt
    if (car.surface === 'gravel' && car.speed > 75 && rand() < 0.85) {
      const isLeft = rand() > 0.5;
      const gx = isLeft ? rlX : rrX;
      const gy = isLeft ? rlY : rrY;
      fx.particles.push({
        kind: 'dust',
        x: gx,
        y: gy,
        vx: -car.vx * 0.22 + (rand() - 0.5) * 45,
        vy: -car.vy * 0.22 + (rand() - 0.5) * 45,
        life: 0.36 + rand() * 0.26,
        maxLife: 0.62,
        size: 4 + rand() * 5,
        grow: 15,
        color: track.theme.runoff,
      });
    }

    // Exhaust boost flame plumes
    if (car.isBoosting && rand() < 0.9) {
      const ex = car.x - cos * (car.length * 0.52);
      const ey = car.y - sin * (car.length * 0.52);
      fx.particles.push({
        kind: 'flame',
        x: ex + (rand() - 0.5) * 5,
        y: ey + (rand() - 0.5) * 5,
        vx: -cos * (120 + rand() * 90) + car.vx * 0.3,
        vy: -sin * (120 + rand() * 90) + car.vy * 0.3,
        life: 0.14 + rand() * 0.08,
        maxLife: 0.22,
        size: 5 + rand() * 4,
        color: rand() > 0.4 ? '#4ce8ff' : '#ffae33',
      });
    }
  }

  // Step particles
  for (let i = fx.particles.length - 1; i >= 0; i--) {
    const pt = fx.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      fx.particles.splice(i, 1);
      continue;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.kind === 'spark') {
      pt.vx *= 0.92;
      pt.vy *= 0.92;
    } else if (pt.grow) {
      pt.size += pt.grow * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
    }
  }

  // Step callouts
  for (let i = fx.callouts.length - 1; i >= 0; i--) {
    fx.callouts[i].life -= dt;
    if (fx.callouts[i].life <= 0) fx.callouts.splice(i, 1);
  }
}

export function renderWorldEffects(ctx, fx, racers) {
  // Persistent rubber skidmarks on tarmac
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < fx.skidSegments.length; i++) {
    const seg = fx.skidSegments[i];
    ctx.strokeStyle = `rgba(14, 16, 20, ${seg.alpha.toFixed(3)})`;
    ctx.lineWidth = seg.width;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
  }
  ctx.restore();

  // Slipstream drafting wind ribbons behind leading cars
  ctx.save();
  for (const car of racers) {
    if (car.drafting > 0.15) {
      const cos = Math.cos(car.angle);
      const sin = Math.sin(car.angle);
      const nx = -sin;
      const ny = cos;
      ctx.strokeStyle = `rgba(175, 240, 255, ${(car.drafting * 0.45).toFixed(3)})`;
      ctx.lineWidth = 2;
      for (const side of [-1, 1]) {
        const startX = car.x + cos * 38 + nx * side * 12;
        const startY = car.y + sin * 38 + ny * side * 12;
        const endX = car.x - cos * 34 + nx * side * 16;
        const endY = car.y - sin * 34 + ny * side * 16;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // Particles: smoke, dust, flames, metallic sparks
  ctx.save();
  for (let i = 0; i < fx.particles.length; i++) {
    const pt = fx.particles[i];
    const t = Math.max(0, pt.life / pt.maxLife);
    if (pt.kind === 'spark') {
      const tx = pt.x - pt.vx * 0.046;
      const ty = pt.y - pt.vy * 0.046;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255, 132, 32, 0.55)';
      ctx.globalAlpha = Math.min(1, t * 1.2);
      ctx.lineWidth = pt.size * 1.7;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.strokeStyle = pt.color;
      ctx.globalAlpha = Math.min(1, t * 1.5);
      ctx.lineWidth = pt.size * 0.85;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    } else if (pt.kind === 'flame') {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = t * 0.9;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.4 + t * 0.7), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = t * (pt.kind === 'smoke' ? 0.44 : 0.48);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function renderScreenSpeedLines(ctx, width, height, speedNorm, isBoosting, phase) {
  const intensity = isBoosting ? Math.max(0.55, speedNorm) : Math.max(0, (speedNorm - 0.68) / 0.32);
  if (intensity <= 0.02) return;

  const cx = width * 0.5;
  const cy = height * 0.5;
  const count = isBoosting ? 34 : 22;

  ctx.save();
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.sin(i * 13.7) * 0.08;
    const pulse = (i * 0.37 + phase * 0.14) % 1;
    const innerR = Math.min(width, height) * (0.43 + pulse * 0.08);
    const outerR = innerR + 75 + intensity * 125;
    const alpha = intensity * (isBoosting ? 0.36 : 0.22) * (1 - pulse * 0.5);
    ctx.strokeStyle = isBoosting
      ? `rgba(110, 238, 255, ${alpha.toFixed(3)})`
      : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
    ctx.lineWidth = isBoosting ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
    ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
    ctx.stroke();
  }
  ctx.restore();
}
