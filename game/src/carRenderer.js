function drawWheel(ctx, x, y, w, h, steerAngle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(steerAngle);
  ctx.fillStyle = '#14171d';
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 2);
  ctx.fill();
  // Subtle tread highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(-w * 0.35, -h * 0.5 + 0.8, w * 0.7, 1.2);
  ctx.restore();
}

function drawGtSilhouette(ctx, car) {
  const { livery } = car;
  const hw = car.width * 0.5;
  const hl = car.length * 0.5;

  // Semi-tucked GT racing tires
  drawWheel(ctx, hl * 0.56, -hw * 0.94, 10, 4.5, car.steerAngle);
  drawWheel(ctx, hl * 0.56, hw * 0.94, 10, 4.5, car.steerAngle);
  drawWheel(ctx, -hl * 0.54, -hw * 0.96, 11, 5, 0);
  drawWheel(ctx, -hl * 0.54, hw * 0.96, 11, 5, 0);

  // Sculpted aerodynamic GT prototype body
  ctx.fillStyle = livery.primary;
  ctx.beginPath();
  ctx.moveTo(hl + 2, 0);
  ctx.bezierCurveTo(hl + 1, -hw * 0.85, hl * 0.4, -hw * 1.05, -hl * 0.25, -hw * 0.98);
  ctx.lineTo(-hl, -hw * 0.88);
  ctx.lineTo(-hl, hw * 0.88);
  ctx.lineTo(-hl * 0.25, hw * 0.98);
  ctx.bezierCurveTo(hl * 0.4, hw * 1.05, hl + 1, hw * 0.85, hl + 2, 0);
  ctx.closePath();
  ctx.fill();

  // Center racing stripe
  ctx.fillStyle = livery.secondary;
  ctx.fillRect(-hl + 2, -3.2, car.length - 5, 6.4);

  // Front carbon splitter & side intakes
  ctx.fillStyle = '#121822';
  ctx.fillRect(hl - 3, -hw * 0.68, 4.5, hw * 1.36);
  ctx.fillRect(-hl * 0.28, -hw * 0.95, 11, 3);
  ctx.fillRect(-hl * 0.28, hw * 0.95 - 3, 11, 3);

  // Teardrop glass cockpit canopy with highlight
  ctx.fillStyle = livery.cockpit;
  ctx.beginPath();
  ctx.ellipse(2, 0, 10.5, 5.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(180, 232, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(5, -1.5, 4.2, 2.1, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Twin-pylon rear GT wing
  ctx.fillStyle = '#11161f';
  ctx.fillRect(-hl - 2, -hw * 0.96, 5.5, hw * 1.92);
  ctx.fillStyle = livery.accent;
  ctx.fillRect(-hl - 2, -hw * 0.96, 5.5, 2.4);
  ctx.fillRect(-hl - 2, hw * 0.96 - 2.4, 5.5, 2.4);
}

function drawMuscleSilhouette(ctx, car) {
  const { livery } = car;
  const hw = car.width * 0.5;
  const hl = car.length * 0.5;

  // Wide muscular wheels
  drawWheel(ctx, hl * 0.58, -hw * 0.94, 10, 4.6, car.steerAngle);
  drawWheel(ctx, hl * 0.58, hw * 0.94, 10, 4.6, car.steerAngle);
  drawWheel(ctx, -hl * 0.55, -hw * 0.98, 12, 5.4, 0);
  drawWheel(ctx, -hl * 0.55, hw * 0.98, 12, 5.4, 0);

  // Broad-shouldered squared fastback coupe chassis
  ctx.fillStyle = livery.primary;
  ctx.beginPath();
  ctx.roundRect(-hl, -hw * 0.94, car.length, car.width * 0.94, [4, 7, 7, 4]);
  ctx.fill();

  // Wide twin muscle stripes
  ctx.fillStyle = livery.secondary;
  ctx.fillRect(-hl + 1, -4.6, car.length - 3, 2.6);
  ctx.fillRect(-hl + 1, 2.0, car.length - 3, 2.6);

  // Sculpted hood scoop
  ctx.fillStyle = '#181417';
  ctx.beginPath();
  ctx.roundRect(5, -4, 11, 8, 2);
  ctx.fill();
  ctx.fillStyle = livery.accent;
  ctx.fillRect(14, -3, 2, 6);

  // Fastback cabin + rear window louvers
  ctx.fillStyle = livery.cockpit;
  ctx.beginPath();
  ctx.roundRect(-12, -6.8, 16, 13.6, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 210, 0.34)';
  ctx.fillRect(-1, -5.4, 4, 10.8);

  // Rear louvers & lip ducktail spoiler
  ctx.strokeStyle = livery.primary;
  ctx.lineWidth = 1.5;
  for (let lx = -11; lx <= -5; lx += 3) {
    ctx.beginPath();
    ctx.moveTo(lx, -5.8);
    ctx.lineTo(lx, 5.8);
    ctx.stroke();
  }
  ctx.fillStyle = '#141518';
  ctx.fillRect(-hl - 1.5, -hw * 0.9, 4, hw * 1.8);
}

function drawFormulaSilhouette(ctx, car) {
  const { livery } = car;
  const hw = car.width * 0.5;
  const hl = car.length * 0.5;

  // Exposed open-wheel suspension arms
  ctx.strokeStyle = '#202938';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(hl * 0.45, -hw * 0.95);
  ctx.lineTo(hl * 0.45, hw * 0.95);
  ctx.moveTo(-hl * 0.52, -hw * 0.98);
  ctx.lineTo(-hl * 0.52, hw * 0.98);
  ctx.stroke();

  // Prominent exposed slick racing wheels
  drawWheel(ctx, hl * 0.48, -hw * 1.0, 11, 5.2, car.steerAngle);
  drawWheel(ctx, hl * 0.48, hw * 1.0, 11, 5.2, car.steerAngle);
  drawWheel(ctx, -hl * 0.54, -hw * 1.04, 12.5, 6.0, 0);
  drawWheel(ctx, -hl * 0.54, hw * 1.04, 12.5, 6.0, 0);

  // Wide front formula aero wing
  ctx.fillStyle = livery.secondary;
  ctx.fillRect(hl - 4, -hw * 1.02, 5.5, hw * 2.04);
  ctx.fillStyle = livery.accent;
  ctx.fillRect(hl - 4, -hw * 1.02, 5.5, 2.5);
  ctx.fillRect(hl - 4, hw * 1.02 - 2.5, 5.5, 2.5);

  // Narrow tapered formula nose cone + sculpted sidepods
  ctx.fillStyle = livery.primary;
  ctx.beginPath();
  ctx.moveTo(hl + 2, 0);
  ctx.lineTo(hl * 0.35, -3.8);
  ctx.lineTo(hl * 0.1, -hw * 0.72);
  ctx.lineTo(-hl * 0.58, -hw * 0.66);
  ctx.lineTo(-hl * 0.92, -3.5);
  ctx.lineTo(-hl * 0.92, 3.5);
  ctx.lineTo(-hl * 0.58, hw * 0.66);
  ctx.lineTo(hl * 0.1, hw * 0.72);
  ctx.lineTo(hl * 0.35, 3.8);
  ctx.closePath();
  ctx.fill();

  // Accent sidepod slash
  ctx.fillStyle = livery.accent;
  ctx.fillRect(-hl * 0.35, -hw * 0.62, 12, 2.4);
  ctx.fillRect(-hl * 0.35, hw * 0.62 - 2.4, 12, 2.4);

  // Open cockpit & driver helmet
  ctx.fillStyle = livery.cockpit;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 7.5, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-1, 0, 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#182230';
  ctx.fillRect(0.2, -2.0, 2.2, 4.0);

  // High-downforce rear formula wing
  ctx.fillStyle = livery.secondary;
  ctx.fillRect(-hl - 2, -hw * 0.88, 6, hw * 1.76);
  ctx.fillStyle = livery.accent;
  ctx.fillRect(-hl - 2, -hw * 0.88, 2.2, hw * 1.76);
}

export function renderCar(ctx, car, track, isPreview = false) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);

  const hl = car.length * 0.5;
  const hw = car.width * 0.5;

  // Night headlights volumetric beam cones
  if (!isPreview && track.theme.headlights) {
    const grad = ctx.createLinearGradient(hl, 0, hl + 150, 0);
    grad.addColorStop(0, 'rgba(225, 245, 255, 0.42)');
    grad.addColorStop(1, 'rgba(225, 245, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(hl, -hw * 0.52);
    ctx.lineTo(hl + 150, -52);
    ctx.lineTo(hl + 150, 52);
    ctx.lineTo(hl, hw * 0.52);
    ctx.closePath();
    ctx.fill();
  }

  // Grounded cast shadow
  ctx.save();
  ctx.translate(4, 5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.roundRect(-hl - 1, -hw * 0.95, car.length + 2, car.width * 0.95, 7);
  ctx.fill();
  ctx.restore();

  // Vehicle class silhouette
  if (car.silhouette === 'muscle') {
    drawMuscleSilhouette(ctx, car);
  } else if (car.silhouette === 'formula') {
    drawFormulaSilhouette(ctx, car);
  } else {
    drawGtSilhouette(ctx, car);
  }

  // Headlight dots
  ctx.fillStyle = '#fff9d6';
  ctx.fillRect(hl - 2.5, -hw * 0.62, 3, 2.8);
  ctx.fillRect(hl - 2.5, hw * 0.62 - 2.8, 3, 2.8);

  // Glowing crimson brake lights when braking
  if (car.isBraking) {
    ctx.fillStyle = 'rgba(255, 36, 48, 0.58)';
    ctx.beginPath();
    ctx.arc(-hl, -hw * 0.52, 7.5, 0, Math.PI * 2);
    ctx.arc(-hl, hw * 0.52, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff2a38';
    ctx.fillRect(-hl - 1.5, -hw * 0.68, 3, 4.2);
    ctx.fillRect(-hl - 1.5, hw * 0.68 - 4.2, 3, 4.2);
  }

  // Exhaust boost afterburner glow
  if (car.isBoosting) {
    ctx.fillStyle = 'rgba(72, 232, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-hl - 2, -4);
    ctx.lineTo(-hl - 18, 0);
    ctx.lineTo(-hl - 2, 4);
    ctx.closePath();
    ctx.fill();
  }

  // Collision / barrier scrape highlight flash
  if (car.scrapeFlash > 0.05) {
    ctx.strokeStyle = `rgba(255, 222, 110, ${(car.scrapeFlash * 0.9).toFixed(2)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-hl - 2, -hw - 1, car.length + 4, car.width + 2, 6);
    ctx.stroke();
  }

  ctx.restore();

  // Subtle floating player chevron or rival tag (never blocks the road)
  if (!isPreview) {
    ctx.save();
    ctx.translate(car.x, car.y - 26);
    if (car.isPlayer) {
      ctx.fillStyle = '#00e5ff';
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(-6, -2);
      ctx.lineTo(6, -2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(11, 16, 24, 0.66)';
      ctx.beginPath();
      ctx.roundRect(-18, -8, 36, 14, 4);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 9px "Avenir Next", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`P${car.position} ${car.shortName}`, 0, -0.5);
    }
    ctx.restore();
  }
}

export function renderSilhouetteCardPreview(ctx, vehicleSpec, cx, cy, scale = 1.65) {
  const previewCar = {
    x: cx,
    y: cy,
    angle: -0.22,
    steerAngle: 0.16,
    length: vehicleSpec.length,
    width: vehicleSpec.width,
    silhouette: vehicleSpec.silhouette,
    livery: vehicleSpec.livery,
    isBraking: false,
    isBoosting: false,
    scrapeFlash: 0,
    isPlayer: false,
  };
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);
  renderCar(ctx, previewCar, { theme: { headlights: false } }, true);
  ctx.restore();
}
