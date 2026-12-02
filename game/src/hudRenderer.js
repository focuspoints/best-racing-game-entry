import { renderSilhouetteCardPreview } from './carRenderer.js';
import { TOTAL_LAPS, TRACKS } from './tracks.js';
import { VEHICLES } from './vehicles.js';

export function formatRaceTime(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--:--.--';
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const hundredths = Math.floor((clamped * 100) % 100);
  return `${mins}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

export function speedToKmh(speedPxPerSec) {
  return Math.round(Math.max(0, speedPxPerSec) * 0.44);
}

export function computeGearAndRpm(car) {
  const kmh = speedToKmh(car.speed);
  const thresholds = [0, 52, 98, 145, 192, 238, 310];
  let gear = 1;
  for (let g = 1; g < thresholds.length - 1; g++) {
    if (kmh >= thresholds[g]) gear = g + 1;
  }
  const low = thresholds[gear - 1];
  const high = thresholds[gear];
  const rpm = Math.max(0.18, Math.min(1.0, (kmh - low) / Math.max(1, high - low) * 0.78 + 0.22));
  return { kmh, gear, rpm };
}

function drawMinimap(ctx, track, racers, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 15, 24, 0.72)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();

  const pad = 16;
  const { bounds } = track;
  const scale = Math.min((w - pad * 2) / bounds.width, (h - pad * 2) / bounds.height);
  const ox = x + (w - bounds.width * scale) * 0.5 - bounds.minX * scale;
  const oy = y + (h - bounds.height * scale) * 0.5 - bounds.minY * scale;

  const mapX = (wx) => ox + wx * scale;
  const mapY = (wy) => oy + wy * scale;

  // Track outline & tarmac ribbon on minimap
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < track.samples.length; i += 3) {
    const sp = track.samples[i];
    if (i === 0) ctx.moveTo(mapX(sp.x), mapY(sp.y));
    else ctx.lineTo(mapX(sp.x), mapY(sp.y));
  }
  ctx.closePath();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.lineWidth = 7.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(216, 228, 242, 0.85)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Checkered finish line marker on minimap
  const fin = track.finishSample;
  const fx = mapX(fin.x);
  const fy = mapY(fin.y);
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(fin.angle);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-2.5, -7, 5, 14);
  ctx.fillStyle = '#ff3655';
  ctx.fillRect(-1.2, -7, 2.4, 7);
  ctx.restore();

  // Rival car dots
  for (const car of racers) {
    if (car.isPlayer) continue;
    ctx.fillStyle = car.livery.primary;
    ctx.beginPath();
    ctx.arc(mapX(car.x), mapY(car.y), 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0a0f18';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Player dot highlighted on top
  const player = racers.find((r) => r.isPlayer);
  if (player) {
    const px = mapX(player.x);
    const py = mapY(player.y);
    ctx.fillStyle = 'rgba(0, 229, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(px, py, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.arc(px, py, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.restore();
}

function drawTachometer(ctx, car, phase, x, y) {
  const radius = 64;
  const cx = x;
  const cy = y;
  const { kmh, gear, rpm: liveRpm } = computeGearAndRpm(car);
  const rpm = phase === 'countdown' ? car.launchRpm : liveRpm;

  ctx.save();
  // Dark circular dial backdrop
  ctx.fillStyle = 'rgba(10, 15, 24, 0.78)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const startAng = Math.PI * 0.78;
  const sweep = Math.PI * 1.44;

  // Base arc track
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 4, startAng, startAng + sweep);
  ctx.stroke();

  // Redline warning arc segment
  ctx.strokeStyle = 'rgba(255, 58, 72, 0.45)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 4, startAng + sweep * 0.8, startAng + sweep);
  ctx.stroke();

  // Active RPM glow arc
  const rpmEnd = startAng + sweep * Math.max(0.04, Math.min(1, rpm));
  const rpmColor = rpm > 0.84 ? '#ff3b4e' : car.isBoosting ? '#3ceeff' : '#ffb830';
  ctx.strokeStyle = rpmColor;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 4, startAng, rpmEnd);
  ctx.stroke();

  // Digital KM/H speed readout
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px "Avenir Next", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(kmh), cx, cy - 6);

  ctx.fillStyle = 'rgba(186, 206, 228, 0.86)';
  ctx.font = '700 11px "Avenir Next", sans-serif';
  ctx.fillText('KM/H', cx, cy + 17);

  // Gear indicator pill
  ctx.fillStyle = car.isBoosting ? '#00d9ff' : '#ff9f1c';
  ctx.beginPath();
  ctx.roundRect(cx - 20, cy + 31, 40, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#09101a';
  ctx.font = '800 12px "Avenir Next", sans-serif';
  ctx.fillText(`G${gear}`, cx, cy + 41.5);

  // Kinetic boost bar directly beneath the dial
  const barW = 136;
  const barH = 10;
  const bx = cx - barW * 0.5;
  const by = cy + radius + 16;

  ctx.fillStyle = 'rgba(10, 15, 24, 0.82)';
  ctx.beginPath();
  ctx.roundRect(bx - 3, by - 3, barW + 6, barH + 6, 6);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.roundRect(bx, by, barW, barH, 4);
  ctx.fill();

  const boostFill = Math.max(0, Math.min(1, car.boostCharge));
  if (boostFill > 0.01) {
    const grad = ctx.createLinearGradient(bx, by, bx + barW, by);
    grad.addColorStop(0, '#00b4ff');
    grad.addColorStop(1, '#5effd2');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(bx, by, barW * boostFill, barH, 4);
    ctx.fill();
  }

  ctx.fillStyle = boostFill > 0.25 ? '#7ef7ff' : 'rgba(200, 214, 230, 0.65)';
  ctx.font = '700 10px "Avenir Next", sans-serif';
  ctx.fillText(car.isBoosting ? 'BOOST ACTIVE' : 'BOOST [SHIFT]', cx, by + 20);
  ctx.restore();
}

function drawRaceHudButtons(ctx, state, width, hitBoxes) {
  const buttons = [
    {
      id: 'toggle-mouse',
      label: state.mouseSteer ? 'MOUSE: ON' : 'MOUSE: OFF',
      x: width - 216,
      y: 162,
      w: 94,
      h: 26,
      active: state.mouseSteer,
    },
    {
      id: 'toggle-mute',
      label: state.muted ? 'SFX: OFF' : 'SFX: ON',
      x: width - 116,
      y: 162,
      w: 94,
      h: 26,
      active: !state.muted,
    },
  ];

  ctx.save();
  for (const b of buttons) {
    hitBoxes.push(b);
    ctx.fillStyle = b.active ? 'rgba(0, 200, 240, 0.26)' : 'rgba(10, 15, 24, 0.68)';
    ctx.strokeStyle = b.active ? 'rgba(0, 229, 255, 0.7)' : 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e8f1fb';
    ctx.font = '700 10px "Avenir Next", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w * 0.5, b.y + b.h * 0.5 + 0.5);
  }
  ctx.restore();
}

export function renderRacingHud(ctx, state, width, height, hitBoxes) {
  const player = state.playerCar;
  const track = state.track;
  if (!player || !track) return;

  // 1. Top-Left Compact Telemetry Pill (POS, LAP, TIMERS, CIRCUIT NAME)
  ctx.save();
  ctx.fillStyle = 'rgba(10, 15, 24, 0.76)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(20, 18, 256, 98, 12);
  ctx.fill();
  ctx.stroke();

  // POS readout
  ctx.fillStyle = 'rgba(168, 190, 214, 0.85)';
  ctx.font = '700 11px "Avenir Next", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('POS', 34, 28);

  ctx.fillStyle = player.position === 1 ? '#ffd147' : '#ffffff';
  ctx.font = '800 34px "Avenir Next", sans-serif';
  ctx.fillText(String(player.position), 33, 41);

  ctx.fillStyle = 'rgba(180, 198, 218, 0.7)';
  ctx.font = '700 15px "Avenir Next", sans-serif';
  ctx.fillText(`/${state.racers.length}`, 58, 56);

  // Vertical divider
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(102, 29, 1.5, 48);

  // LAP readout
  ctx.fillStyle = 'rgba(168, 190, 214, 0.85)';
  ctx.font = '700 11px "Avenir Next", sans-serif';
  ctx.fillText('LAP', 116, 28);

  const shownLap = Math.min(TOTAL_LAPS, player.lap);
  ctx.fillStyle = '#00e5ff';
  ctx.font = '800 34px "Avenir Next", sans-serif';
  ctx.fillText(String(shownLap), 115, 41);

  ctx.fillStyle = 'rgba(180, 198, 218, 0.7)';
  ctx.font = '700 15px "Avenir Next", sans-serif';
  ctx.fillText(`/${TOTAL_LAPS}`, 140, 56);

  // Current lap & Best lap timers
  const currentLapElapsed = state.phase === 'countdown' ? 0 : Math.max(0, state.raceTime - player.lapStartTime);
  ctx.fillStyle = 'rgba(168, 190, 214, 0.85)';
  ctx.font = '700 10px "Avenir Next", sans-serif';
  ctx.fillText('LAP TIME', 184, 29);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 13px "Avenir Next", monospace';
  ctx.fillText(formatRaceTime(currentLapElapsed), 184, 42);

  ctx.fillStyle = 'rgba(168, 190, 214, 0.85)';
  ctx.font = '700 10px "Avenir Next", sans-serif';
  ctx.fillText('BEST', 184, 60);
  ctx.fillStyle = '#5effb8';
  ctx.font = '700 13px "Avenir Next", monospace';
  ctx.fillText(formatRaceTime(player.bestLapTime), 184, 73);

  // Bottom accent strip with track + vehicle label
  ctx.fillStyle = track.theme.accent;
  ctx.fillRect(34, 93, 24, 3);
  ctx.fillStyle = 'rgba(220, 232, 245, 0.85)';
  ctx.font = '700 10px "Avenir Next", sans-serif';
  ctx.fillText(`${track.name} · ${player.vehicleName}`, 64, 90);
  ctx.restore();

  // 2. Top-Right Circuit Minimap + compact utility toggles
  drawMinimap(ctx, track, state.racers, width - 216, 18, 196, 136);
  drawRaceHudButtons(ctx, state, width, hitBoxes);

  // 3. Bottom-Right Speedometer / Tachometer / Gear / Boost
  drawTachometer(ctx, player, state.phase, width - 98, height - 116);

  // 4. Bottom-Left Minimal Controls Bar & Active Technique Badges
  ctx.save();
  const badges = [];
  if (player.isDrifting) badges.push({ label: 'DRIFT CHARGE', color: '#ffb830' });
  if (player.drafting > 0.25) badges.push({ label: 'SLIPSTREAM DRAFT', color: '#4ce8ff' });
  if (player.isBoosting) badges.push({ label: 'BOOST SURGE', color: '#5effb8' });
  if (player.surface === 'gravel') badges.push({ label: 'GRAVEL RUNOFF', color: '#ff6f42' });

  let badgeX = 22;
  for (const badge of badges) {
    ctx.font = '800 11px "Avenir Next", sans-serif';
    const bw = ctx.measureText(badge.label).width + 20;
    ctx.fillStyle = 'rgba(10, 15, 24, 0.82)';
    ctx.strokeStyle = badge.color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(badgeX, height - 68, bw, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = badge.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge.label, badgeX + bw * 0.5, height - 55.5);
    badgeX += bw + 8;
  }

  ctx.fillStyle = 'rgba(10, 15, 24, 0.62)';
  ctx.beginPath();
  ctx.roundRect(22, height - 38, 412, 22, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(210, 224, 238, 0.78)';
  ctx.font = '600 10.5px "Avenir Next", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / ARROWS Drive · SPACE Drift · SHIFT Boost · R Restart · P Pause', 32, height - 27);
  ctx.restore();

  // 5. Floating race callouts (top-center, never obscures car)
  if (state.effects.callouts.length > 0 && state.phase === 'racing') {
    const topCall = state.effects.callouts[0];
    const alpha = Math.min(1, topCall.life * 2.2);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(10, 15, 24, 0.82)';
    ctx.strokeStyle = topCall.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(width * 0.5 - 150, 24, 300, topCall.subtext ? 50 : 36, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = topCall.color;
    ctx.font = '800 16px "Avenir Next", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(topCall.text, width * 0.5, topCall.subtext ? 41 : 42);
    if (topCall.subtext) {
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 11px "Avenir Next", sans-serif';
      ctx.fillText(topCall.subtext, width * 0.5, 60);
    }
    ctx.restore();
  }

  // 6. Five-Red-Lights Standing Start Gantry Overlay during countdown
  if (state.phase === 'countdown') {
    drawCountdownGantry(ctx, state, width);
  }
}

function drawCountdownGantry(ctx, state, width) {
  const cx = width * 0.5;
  const y = 32;
  const barW = 310;
  const barH = 70;

  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 22, 0.88)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cx - barW * 0.5, y, barW, barH, 14);
  ctx.fill();
  ctx.stroke();

  const lightsLit = state.countdownLights;
  for (let i = 0; i < 5; i++) {
    const lx = cx + (i - 2) * 52;
    const ly = y + 35;
    const isLit = i < lightsLit;

    if (isLit) {
      const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 26);
      glow.addColorStop(0, 'rgba(255, 44, 58, 0.92)');
      glow.addColorStop(1, 'rgba(255, 44, 58, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = isLit ? '#ff2a3a' : '#232c3b';
    ctx.beginPath();
    ctx.arc(lx, ly, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isLit ? '#ff9ea6' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Launch RPM sweet-spot bar underneath gantry
  const rpmW = 240;
  const rpmX = cx - rpmW * 0.5;
  const rpmY = y + barH + 14;
  ctx.fillStyle = 'rgba(10, 14, 22, 0.84)';
  ctx.beginPath();
  ctx.roundRect(rpmX - 10, rpmY - 6, rpmW + 20, 38, 9);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(rpmX, rpmY + 2, rpmW, 10);

  // Green launch sweet-spot window (0.62..0.90)
  ctx.fillStyle = 'rgba(40, 232, 144, 0.38)';
  ctx.fillRect(rpmX + rpmW * 0.62, rpmY, rpmW * 0.28, 14);
  ctx.strokeStyle = '#28e890';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(rpmX + rpmW * 0.62, rpmY, rpmW * 0.28, 14);

  // Current launch RPM marker
  const rpm = state.playerCar ? state.playerCar.launchRpm : 0;
  const inSweet = rpm >= 0.62 && rpm <= 0.9;
  ctx.fillStyle = inSweet ? '#28e890' : '#ffae33';
  ctx.fillRect(rpmX, rpmY + 2, rpmW * Math.min(1, rpm), 10);

  ctx.fillStyle = inSweet ? '#5effb8' : '#d8e4f2';
  ctx.font = '700 10.5px "Avenir Next", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(
    inSweet ? 'PERFECT LAUNCH ZONE — HOLD!' : 'HOLD W / UP / CLICK TO REV IN GREEN ZONE',
    cx,
    rpmY + 18,
  );
  ctx.restore();
}

export function renderTitleOverlay(ctx, state, width, height, hitBoxes) {
  ctx.save();
  // Soft dark editorial vignette keeping the live rendered circuit clearly visible behind
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, 'rgba(8, 13, 21, 0.86)');
  bg.addColorStop(0.5, 'rgba(8, 13, 21, 0.68)');
  bg.addColorStop(1, 'rgba(8, 13, 21, 0.9)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Header brand title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#00e5ff';
  ctx.font = '800 13px "Avenir Next", sans-serif';
  ctx.fillText('ORIGINAL GRAND PRIX CIRCUIT RACER · 3 CIRCUITS · 3 CARS', width * 0.5, 36);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 58px "Avenir Next", sans-serif';
  ctx.fillText('SOLARIS APEX', width * 0.5, 56);

  // Section 1: Circuit Selector Cards
  const trackY = 148;
  const trackCardW = 340;
  const trackCardH = 178;
  const trackGap = 24;
  const trackStartX = (width - (trackCardW * 3 + trackGap * 2)) * 0.5;

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(200, 218, 236, 0.85)';
  ctx.font = '800 12px "Avenir Next", sans-serif';
  ctx.fillText('1. SELECT CIRCUIT', trackStartX, trackY - 22);

  TRACKS.forEach((tr, idx) => {
    const tx = trackStartX + idx * (trackCardW + trackGap);
    const selected = tr.id === state.selectedTrackId;
    hitBoxes.push({ id: `track:${tr.id}`, x: tx, y: trackY, w: trackCardW, h: trackCardH });

    ctx.fillStyle = selected ? 'rgba(18, 30, 46, 0.94)' : 'rgba(12, 18, 28, 0.82)';
    ctx.strokeStyle = selected ? tr.theme.accent : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = selected ? 2.8 : 1.4;
    ctx.beginPath();
    ctx.roundRect(tx, trackY, trackCardW, trackCardH, 14);
    ctx.fill();
    ctx.stroke();

    // Mini track outline preview inside card
    const pad = 22;
    const prevW = trackCardW - pad * 2;
    const prevH = 92;
    const scale = Math.min(prevW / tr.bounds.width, prevH / tr.bounds.height);
    const ox = tx + (trackCardW - tr.bounds.width * scale) * 0.5 - tr.bounds.minX * scale;
    const oy = trackY + 14 + (prevH - tr.bounds.height * scale) * 0.5 - tr.bounds.minY * scale;

    ctx.beginPath();
    for (let i = 0; i < tr.samples.length; i += 4) {
      const sp = tr.samples[i];
      if (i === 0) ctx.moveTo(ox + sp.x * scale, oy + sp.y * scale);
      else ctx.lineTo(ox + sp.x * scale, oy + sp.y * scale);
    }
    ctx.closePath();
    ctx.strokeStyle = selected ? tr.theme.accent : 'rgba(200, 218, 238, 0.65)';
    ctx.lineWidth = 4.5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 16px "Avenir Next", sans-serif';
    ctx.fillText(tr.name, tx + 18, trackY + 118);

    ctx.fillStyle = 'rgba(186, 204, 224, 0.82)';
    ctx.font = '600 12px "Avenir Next", sans-serif';
    ctx.fillText(tr.subtitle, tx + 18, trackY + 142);

    ctx.fillStyle = tr.theme.accent;
    ctx.font = '800 11px "Avenir Next", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(tr.difficulty, tx + trackCardW - 18, trackY + 143);
    ctx.textAlign = 'left';
  });

  // Section 2: Car Selector Cards with real procedural silhouettes & stat bars
  const carY = 374;
  const carCardW = 340;
  const carCardH = 216;
  const carGap = 24;
  const carStartX = (width - (carCardW * 3 + carGap * 2)) * 0.5;

  ctx.fillStyle = 'rgba(200, 218, 236, 0.85)';
  ctx.font = '800 12px "Avenir Next", sans-serif';
  ctx.fillText('2. SELECT MACHINE', carStartX, carY - 22);

  VEHICLES.forEach((veh, idx) => {
    const cx = carStartX + idx * (carCardW + carGap);
    const selected = veh.id === state.selectedVehicleId;
    hitBoxes.push({ id: `vehicle:${veh.id}`, x: cx, y: carY, w: carCardW, h: carCardH });

    ctx.fillStyle = selected ? 'rgba(18, 30, 46, 0.94)' : 'rgba(12, 18, 28, 0.82)';
    ctx.strokeStyle = selected ? veh.livery.primary : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = selected ? 2.8 : 1.4;
    ctx.beginPath();
    ctx.roundRect(cx, carY, carCardW, carCardH, 14);
    ctx.fill();
    ctx.stroke();

    renderSilhouetteCardPreview(ctx, veh, cx + 82, carY + 56, 1.8);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 17px "Avenir Next", sans-serif';
    ctx.fillText(veh.name, cx + 150, carY + 24);

    ctx.fillStyle = veh.livery.accent;
    ctx.font = '800 10.5px "Avenir Next", sans-serif';
    ctx.fillText(veh.classLabel, cx + 150, carY + 48);

    ctx.fillStyle = 'rgba(195, 210, 226, 0.82)';
    ctx.font = '600 11px "Avenir Next", sans-serif';
    ctx.fillText(veh.tagline, cx + 18, carY + 100);

    const statRows = [
      ['SPEED', veh.stats.topSpeed],
      ['ACCEL', veh.stats.acceleration],
      ['GRIP', veh.stats.handling],
      ['BRAKE', veh.stats.braking],
    ];
    statRows.forEach(([label, val], sIdx) => {
      const sy = carY + 126 + sIdx * 20;
      ctx.fillStyle = 'rgba(176, 194, 214, 0.82)';
      ctx.font = '700 10px "Avenir Next", sans-serif';
      ctx.fillText(label, cx + 18, sy);

      const barX = cx + 76;
      const barW = carCardW - 102;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(barX, sy + 2, barW, 8);
      ctx.fillStyle = selected ? veh.livery.primary : 'rgba(200, 220, 240, 0.72)';
      ctx.fillRect(barX, sy + 2, (barW * val) / 10, 8);
    });
  });

  // Start Race CTA button
  const btnW = 300;
  const btnH = 58;
  const btnX = width * 0.5 - btnW * 0.5;
  const btnY = 636;
  hitBoxes.push({ id: 'start-race', x: btnX, y: btnY, w: btnW, h: btnH });

  const ctaGrad = ctx.createLinearGradient(btnX, btnY, btnX + btnW, btnY);
  ctaGrad.addColorStop(0, '#00c6ff');
  ctaGrad.addColorStop(1, '#00f2a9');
  ctx.fillStyle = ctaGrad;
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, btnW, btnH, 14);
  ctx.fill();

  ctx.fillStyle = '#07131e';
  ctx.font = '900 20px "Avenir Next", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('START GRAND PRIX', width * 0.5, btnY + btnH * 0.5 + 1);

  ctx.fillStyle = 'rgba(200, 218, 236, 0.76)';
  ctx.font = '600 12.5px "Avenir Next", sans-serif';
  ctx.fillText(
    'Keyboard: WASD / Arrows · SPACE Drift · SHIFT Boost   |   Mouse: Click buttons or enable Mouse Steer in race',
    width * 0.5,
    724,
  );
  ctx.restore();
}

export function renderFinishOverlay(ctx, state, width, height, hitBoxes) {
  const player = state.playerCar;
  if (!player) return;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 20, 0.74)';
  ctx.fillRect(0, 0, width, height);

  const cardW = 660;
  const cardH = 516;
  const cx = width * 0.5 - cardW * 0.5;
  const cy = height * 0.5 - cardH * 0.5;

  ctx.fillStyle = 'rgba(13, 20, 32, 0.96)';
  ctx.strokeStyle = player.position === 1 ? '#ffd147' : '#00e5ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(cx, cy, cardW, cardH, 18);
  ctx.fill();
  ctx.stroke();

  // Checkered header ribbon
  for (let i = 0; i < 33; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#141a24';
    ctx.fillRect(cx + i * 20, cy, 20, 12);
  }

  const ord = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH'][player.position - 1] || `P${player.position}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = player.position === 1 ? '#ffd147' : '#00e5ff';
  ctx.font = '800 13px "Avenir Next", sans-serif';
  ctx.fillText(`CHECKERED FLAG · ${state.track.name}`, width * 0.5, cy + 24);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 40px "Avenir Next", sans-serif';
  ctx.fillText(player.position === 1 ? `${ord} PLACE — VICTORY!` : `FINISHED ${ord} / ${state.racers.length}`, width * 0.5, cy + 44);

  // Standings table
  const tableY = cy + 108;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(164, 184, 208, 0.8)';
  ctx.font = '700 11px "Avenir Next", sans-serif';
  ctx.fillText('POS', cx + 32, tableY);
  ctx.fillText('DRIVER', cx + 82, tableY);
  ctx.fillText('CAR', cx + 274, tableY);
  ctx.fillText('TIME / BEST', cx + 458, tableY);

  const standings = [...state.racers].sort((a, b) => a.position - b.position);
  standings.forEach((r, idx) => {
    const ry = tableY + 24 + idx * 38;
    ctx.fillStyle = r.isPlayer ? 'rgba(0, 229, 255, 0.16)' : idx % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'transparent';
    ctx.beginPath();
    ctx.roundRect(cx + 22, ry - 4, cardW - 44, 32, 6);
    ctx.fill();

    ctx.fillStyle = idx === 0 ? '#ffd147' : r.isPlayer ? '#00e5ff' : '#e2e8f0';
    ctx.font = '800 14px "Avenir Next", sans-serif';
    ctx.fillText(`P${r.position}`, cx + 34, ry + 4);

    ctx.fillStyle = r.livery.primary;
    ctx.fillRect(cx + 72, ry + 4, 5, 16);

    ctx.fillStyle = r.isPlayer ? '#ffffff' : '#dce6f2';
    ctx.font = r.isPlayer ? '800 14px "Avenir Next", sans-serif' : '600 13.5px "Avenir Next", sans-serif';
    ctx.fillText(r.driver, cx + 84, ry + 4);

    ctx.fillStyle = 'rgba(188, 204, 224, 0.85)';
    ctx.font = '600 12.5px "Avenir Next", sans-serif';
    ctx.fillText(r.vehicleName, cx + 274, ry + 5);

    const timeLabel = r.finishTime !== null ? formatRaceTime(r.finishTime) : 'RACING';
    ctx.fillStyle = r.isPlayer ? '#5effb8' : '#e2e8f0';
    ctx.font = '700 13px "Avenir Next", monospace';
    ctx.fillText(timeLabel, cx + 458, ry + 5);
  });

  // Player lap splits summary
  const splitsY = cy + 368;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath();
  ctx.roundRect(cx + 24, splitsY, cardW - 48, 52, 10);
  ctx.fill();

  const splitText = player.lapTimes
    .map((t, i) => `LAP ${i + 1}: ${formatRaceTime(t)}`)
    .join('   ·   ');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d8e6f5';
  ctx.font = '700 12.5px "Avenir Next", monospace';
  ctx.fillText(splitText || `TOTAL: ${formatRaceTime(player.finishTime)}`, width * 0.5, splitsY + 12);
  ctx.fillStyle = '#5effb8';
  ctx.font = '700 11.5px "Avenir Next", sans-serif';
  ctx.fillText(`BEST LAP: ${formatRaceTime(player.bestLapTime)}`, width * 0.5, splitsY + 32);

  // Action buttons
  const btnY = cy + 440;
  const b1 = { id: 'restart-race', x: cx + 96, y: btnY, w: 220, h: 48 };
  const b2 = { id: 'back-garage', x: cx + 344, y: btnY, w: 220, h: 48 };
  hitBoxes.push(b1, b2);

  ctx.fillStyle = '#00e5ff';
  ctx.beginPath();
  ctx.roundRect(b1.x, b1.y, b1.w, b1.h, 11);
  ctx.fill();
  ctx.fillStyle = '#07121e';
  ctx.font = '800 15px "Avenir Next", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('RACE AGAIN [R]', b1.x + b1.w * 0.5, b1.y + b1.h * 0.5);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(b2.x, b2.y, b2.w, b2.h, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CHANGE TRACK / CAR', b2.x + b2.w * 0.5, b2.y + b2.h * 0.5);
  ctx.restore();
}

export function renderPauseOverlay(ctx, width, height, hitBoxes) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 20, 0.68)';
  ctx.fillRect(0, 0, width, height);

  const w = 360;
  const h = 230;
  const x = width * 0.5 - w * 0.5;
  const y = height * 0.5 - h * 0.5;

  ctx.fillStyle = 'rgba(13, 20, 32, 0.96)';
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px "Avenir Next", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('PAUSED', width * 0.5, y + 24);

  const resumeBtn = { id: 'resume-race', x: x + 46, y: y + 84, w: w - 92, h: 42 };
  const garageBtn = { id: 'back-garage', x: x + 46, y: y + 142, w: w - 92, h: 42 };
  hitBoxes.push(resumeBtn, garageBtn);

  ctx.fillStyle = '#00e5ff';
  ctx.beginPath();
  ctx.roundRect(resumeBtn.x, resumeBtn.y, resumeBtn.w, resumeBtn.h, 10);
  ctx.fill();
  ctx.fillStyle = '#07121e';
  ctx.font = '800 15px "Avenir Next", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('RESUME [P]', width * 0.5, resumeBtn.y + 21);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.roundRect(garageBtn.x, garageBtn.y, garageBtn.w, garageBtn.h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('GARAGE / TRACK SELECT', width * 0.5, garageBtn.y + 21);
  ctx.restore();
}
