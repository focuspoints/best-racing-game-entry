import { getStartingGridSlot, WORLD_HEIGHT, WORLD_WIDTH } from './tracks.js';

const bakedTrackCache = new Map();

function createSeededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function traceClosedRibbon(ctx, samples, offset) {
  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const sp = samples[i];
    const px = sp.x + sp.nx * offset;
    const py = sp.y + sp.ny * offset;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function strokeCenterline(ctx, samples) {
  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const sp = samples[i];
    if (i === 0) ctx.moveTo(sp.x, sp.y);
    else ctx.lineTo(sp.x, sp.y);
  }
  ctx.closePath();
  ctx.stroke();
}

function drawGroundBackdrop(ctx, track, rng) {
  const { theme } = track;
  ctx.fillStyle = theme.groundBase;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  if (theme.type === 'harbor') {
    // Sunlit mowing/contour bands across coastal hillside
    ctx.fillStyle = theme.groundAccent;
    for (let x = -200; x < WORLD_WIDTH + 200; x += 120) {
      ctx.globalAlpha = 0.25;
      ctx.fillRect(x, 0, 56, WORLD_HEIGHT);
    }
    ctx.globalAlpha = 1;

    // Marina water polygons with shallow turquoise shelf + deep center + ripples
    for (const poly of track.scenery.waterPolygons) {
      ctx.save();
      ctx.beginPath();
      poly.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fillStyle = theme.waterShore;
      ctx.fill();
      ctx.lineWidth = 18;
      ctx.strokeStyle = '#d7caa8';
      ctx.stroke();

      ctx.clip();
      ctx.fillStyle = theme.waterMid;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      // Subtle deep water gradient + sun shimmer ripples
      ctx.strokeStyle = 'rgba(220, 250, 255, 0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 160; i++) {
        const wx = rng() * WORLD_WIDTH;
        const wy = rng() * WORLD_HEIGHT;
        const wl = 18 + rng() * 38;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + wl, wy + (rng() - 0.5) * 3);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Wooden marina piers and sailboats
    for (const yacht of track.scenery.yachts) {
      ctx.save();
      ctx.translate(yacht.x, yacht.y);
      ctx.rotate(yacht.angle);
      ctx.scale(yacht.size, yacht.size);

      // Cast water shadow
      ctx.fillStyle = 'rgba(5, 34, 48, 0.35)';
      ctx.beginPath();
      ctx.ellipse(6, 7, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hull
      ctx.fillStyle = '#f8fbff';
      ctx.beginPath();
      ctx.moveTo(28, 0);
      ctx.quadraticCurveTo(10, -10, -24, -7);
      ctx.lineTo(-24, 7);
      ctx.quadraticCurveTo(10, 10, 28, 0);
      ctx.closePath();
      ctx.fill();

      // Teak deck & cabin
      ctx.fillStyle = '#c89b67';
      ctx.fillRect(-16, -4.5, 22, 9);
      ctx.fillStyle = '#1d5b7a';
      ctx.fillRect(-2, -3.5, 10, 7);
      ctx.restore();
    }

    // Iconic harbor lighthouse near inner hairpin
    if (track.scenery.lighthouse) {
      const lh = track.scenery.lighthouse;
      ctx.save();
      ctx.translate(lh.x, lh.y);
      ctx.fillStyle = 'rgba(10, 25, 35, 0.32)';
      ctx.beginPath();
      ctx.ellipse(16, 18, 28, 18, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d4cbb8';
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e03e34';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5b8';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (theme.type === 'canyon') {
    // Desert contour bands & red-rock mesas
    ctx.strokeStyle = 'rgba(122, 54, 24, 0.24)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      const cx = rng() * WORLD_WIDTH;
      const cy = rng() * WORLD_HEIGHT;
      ctx.ellipse(cx, cy, 220 + rng() * 340, 120 + rng() * 200, rng() * Math.PI, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const mesa of track.scenery.mesas) {
      ctx.save();
      ctx.translate(mesa.x, mesa.y);
      ctx.rotate(mesa.rot);

      // Long sunset shadow
      ctx.fillStyle = theme.shadowColor;
      ctx.beginPath();
      ctx.ellipse(26, 22, mesa.rx * 1.03, mesa.ry * 1.03, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lower cliff skirt
      ctx.fillStyle = theme.groundAccent;
      ctx.beginPath();
      ctx.ellipse(0, 0, mesa.rx, mesa.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sunlit mesa rim
      ctx.fillStyle = theme.mesaRim;
      ctx.beginPath();
      ctx.ellipse(-6, -5, mesa.rx * 0.82, mesa.ry * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();

      // Flat red-rock plateau top
      ctx.fillStyle = theme.mesaTop;
      ctx.beginPath();
      ctx.ellipse(-9, -8, mesa.rx * 0.68, mesa.ry * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Night circuit twilight terrain with subtle mountain contour grid
    ctx.strokeStyle = 'rgba(42, 66, 98, 0.25)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < WORLD_WIDTH; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y < WORLD_HEIGHT; y += 90) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_WIDTH, y);
      ctx.stroke();
    }
  }
}

function drawGrandstand(ctx, stand, theme, rng) {
  ctx.save();
  ctx.translate(stand.x, stand.y);
  ctx.rotate(stand.angle);

  // Drop shadow
  ctx.fillStyle = theme.shadowColor;
  ctx.fillRect(-stand.length * 0.5 + 10, -stand.depth * 0.5 + 10, stand.length, stand.depth);

  // Structure base
  ctx.fillStyle = theme.type === 'night' ? '#1c2738' : '#dde3ea';
  ctx.fillRect(-stand.length * 0.5, -stand.depth * 0.5, stand.length, stand.depth);

  // Tiered spectator rows
  const rows = 4;
  const rowH = (stand.depth - 10) / rows;
  const seatPalette = ['#ff595e', '#ffca3a', '#4cc9f0', '#f8f9fa', '#ff9f1c', '#9b5de5'];
  for (let r = 0; r < rows; r++) {
    const ry = -stand.depth * 0.5 + 5 + r * rowH;
    ctx.fillStyle = theme.type === 'night' ? '#253348' : '#b7c2ce';
    ctx.fillRect(-stand.length * 0.5 + 6, ry, stand.length - 12, rowH - 2);
    for (let sx = -stand.length * 0.5 + 12; sx < stand.length * 0.5 - 12; sx += 9) {
      if (rng() > 0.22) {
        ctx.fillStyle = seatPalette[Math.floor(rng() * seatPalette.length)];
        ctx.fillRect(sx, ry + 1.5, 5, rowH - 4.5);
      }
    }
  }

  // Translucent modern roof canopy strip along back edge
  ctx.fillStyle = theme.type === 'canyon' ? '#d95326' : theme.accent;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(-stand.length * 0.5, stand.depth * 0.5 - 8, stand.length, 8);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawSceneryFoliageAndRocks(ctx, track, rng) {
  const { theme } = track;
  const clearance = track.roadHalfWidth + track.curbWidth + track.runoffWidth + 55;
  const count = theme.type === 'canyon' ? 140 : 190;

  for (let i = 0; i < count; i++) {
    const x = 90 + rng() * (WORLD_WIDTH - 180);
    const y = 90 + rng() * (WORLD_HEIGHT - 180);

    // Keep clear of track corridor and grandstands
    let tooClose = false;
    for (let s = 0; s < track.samples.length; s += 4) {
      const sp = track.samples[s];
      const dx = x - sp.x;
      const dy = y - sp.y;
      if (dx * dx + dy * dy < clearance * clearance) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    if (theme.type === 'harbor' && y > 1970) continue;

    // Skip inner marina lake area on Solaris Harbor
    if (theme.type === 'harbor' && x > 1100 && x < 2360 && y > 820 && y < 1580) continue;

    const r = 10 + rng() * 14;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = theme.shadowColor;
    ctx.beginPath();
    ctx.arc(6, 7, r, 0, Math.PI * 2);
    ctx.fill();

    if (theme.type === 'canyon') {
      ctx.fillStyle = rng() > 0.35 ? '#8a4626' : '#6f7e44';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 200, 150, 0.25)';
      ctx.beginPath();
      ctx.arc(-r * 0.25, -r * 0.25, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme.type === 'night') {
      ctx.fillStyle = '#1c333d';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#294957';
      ctx.beginPath();
      ctx.arc(-r * 0.22, -r * 0.22, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = rng() > 0.4 ? '#2b6a3f' : '#39834b';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#53a862';
      ctx.beginPath();
      ctx.arc(-r * 0.25, -r * 0.25, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function bakeTrackCanvas(track) {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_WIDTH;
  canvas.height = WORLD_HEIGHT;
  const ctx = canvas.getContext('2d');
  const rng = createSeededRng(track.id.length * 9187 + track.roadHalfWidth * 31);
  const { theme, samples } = track;

  // 1. Ground, water, mesas, yachts
  drawGroundBackdrop(ctx, track, rng);

  // 2. Outer wall border + gravel runoff apron
  const totalCorridor = (track.roadHalfWidth + track.curbWidth + track.runoffWidth + track.barrierWidth) * 2;
  const runoffSpan = (track.roadHalfWidth + track.curbWidth + track.runoffWidth) * 2;

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Safety barrier outer base
  ctx.strokeStyle = theme.wallA;
  ctx.lineWidth = totalCorridor;
  strokeCenterline(ctx, samples);

  // Alternating colored safety wall dashes
  ctx.save();
  ctx.strokeStyle = theme.wallB;
  ctx.lineWidth = totalCorridor - 4;
  ctx.setLineDash([28, 28]);
  strokeCenterline(ctx, samples);
  ctx.restore();

  // Gravel runoff trap surface
  ctx.strokeStyle = theme.runoff;
  ctx.lineWidth = runoffSpan;
  strokeCenterline(ctx, samples);

  // Procedural gravel pebbles along runoff
  ctx.fillStyle = theme.runoffSpeck;
  for (let i = 0; i < samples.length; i += 2) {
    const sp = samples[i];
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const dist = track.roadHalfWidth + track.curbWidth + 6 + rng() * (track.runoffWidth - 10);
        const px = sp.x + sp.nx * side * dist + (rng() - 0.5) * 14;
        const py = sp.y + sp.ny * side * dist + (rng() - 0.5) * 14;
        ctx.fillRect(px, py, 3, 3);
      }
    }
  }

  // 3. Asphalt edge lip + main dark tarmac
  const curbTotal = (track.roadHalfWidth + track.curbWidth) * 2;
  ctx.strokeStyle = theme.asphaltEdge;
  ctx.lineWidth = curbTotal;
  strokeCenterline(ctx, samples);

  // Rumble curbs on corners (both inside & outside of corners, painted alternating stripes)
  for (let i = 0; i < samples.length; i++) {
    const sp = samples[i];
    const next = samples[(i + 1) % samples.length];
    const isCorner = Math.abs(sp.curvature) > 0.0012;
    if (!isCorner) continue;

    const stripeColor = Math.floor(i / 2) % 2 === 0 ? theme.curbA : theme.curbB;
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = track.curbWidth;
    for (const side of [-1, 1]) {
      const off = side * (track.roadHalfWidth + track.curbWidth * 0.45);
      ctx.beginPath();
      ctx.moveTo(sp.x + sp.nx * off, sp.y + sp.ny * off);
      ctx.lineTo(next.x + next.nx * off, next.y + next.ny * off);
      ctx.stroke();
    }
  }

  // Main racing asphalt
  ctx.strokeStyle = theme.asphalt;
  ctx.lineWidth = track.roadHalfWidth * 2;
  strokeCenterline(ctx, samples);

  // Subtle asphalt aggregate texture & dark rubberized racing groove
  ctx.save();
  ctx.strokeStyle = theme.groove;
  ctx.lineWidth = track.roadHalfWidth * 0.72;
  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const sp = samples[i];
    const grooveOff = Math.max(-1, Math.min(1, sp.curvature * 240)) * track.roadHalfWidth * 0.45;
    const gx = sp.x + sp.nx * grooveOff;
    const gy = sp.y + sp.ny * grooveOff;
    if (i === 0) ctx.moveTo(gx, gy);
    else ctx.lineTo(gx, gy);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Crisp white track edge lines
  ctx.strokeStyle = theme.type === 'night' ? 'rgba(180, 238, 255, 0.78)' : 'rgba(248, 250, 252, 0.85)';
  ctx.lineWidth = 3;
  traceClosedRibbon(ctx, samples, track.roadHalfWidth - 3);
  ctx.stroke();
  traceClosedRibbon(ctx, samples, -(track.roadHalfWidth - 3));
  ctx.stroke();

  // Subtle center lane guide dashes on straights
  ctx.save();
  ctx.strokeStyle = theme.type === 'night' ? 'rgba(0, 229, 255, 0.2)' : 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 26]);
  strokeCenterline(ctx, samples);
  ctx.restore();

  // 4. Braking zone 100m / 50m markers & apex chevrons (visually cues early braking!)
  for (const bm of track.brakeMarkers) {
    const sp = samples[bm.sampleIndex];
    const side = bm.side;
    const boardDist = track.roadHalfWidth + track.curbWidth + 22;
    const bx = sp.x + sp.nx * side * boardDist;
    const by = sp.y + sp.ny * side * boardDist;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(sp.angle);
    // White marker board with bold distance readout
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-16, -9, 32, 18);
    ctx.strokeStyle = '#151b24';
    ctx.lineWidth = 2;
    ctx.strokeRect(-16, -9, 32, 18);
    ctx.fillStyle = '#d93025';
    ctx.font = 'bold 11px "Avenir Next", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bm.label, 0, 1);
    ctx.restore();

    // Subtle painted red/amber braking strip on outer tarmac edge
    const paintOff = side * (track.roadHalfWidth - 10);
    ctx.save();
    ctx.translate(sp.x + sp.nx * paintOff, sp.y + sp.ny * paintOff);
    ctx.rotate(sp.angle);
    ctx.fillStyle = bm.label === '50' ? 'rgba(255, 72, 56, 0.7)' : 'rgba(255, 196, 46, 0.65)';
    ctx.fillRect(-12, -3, 24, 6);
    ctx.restore();
  }

  // Night circuit glowing apex chevron signs on outside of hairpins
  for (const apex of track.apexes) {
    const sp = samples[apex.index];
    const outerSide = -apex.turnSign;
    for (let k = -2; k <= 2; k++) {
      const idx = (apex.index + k * 4 + samples.length) % samples.length;
      const asp = samples[idx];
      const dist = track.roadHalfWidth + track.curbWidth + track.runoffWidth + 6;
      ctx.save();
      ctx.translate(asp.x + asp.nx * outerSide * dist, asp.y + asp.ny * outerSide * dist);
      ctx.rotate(asp.angle);
      ctx.fillStyle = theme.type === 'night' ? '#00e5ff' : '#ffd13b';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 5. Staggered starting grid boxes behind the start/finish line
  for (let slotIdx = 0; slotIdx < 6; slotIdx++) {
    const slot = getStartingGridSlot(track, slotIdx);
    ctx.save();
    ctx.translate(slot.x, slot.y);
    ctx.rotate(slot.angle);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, -15);
    ctx.lineTo(25, -15);
    ctx.lineTo(25, 15);
    ctx.lineTo(14, 15);
    ctx.stroke();

    // Subtle grid number painted on tarmac
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.font = 'bold 12px "Avenir Next", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`P${slotIdx + 1}`, 4, 0);
    ctx.restore();
  }

  // 6. Bold Checkered Start/Finish Line across the full track width
  const fin = track.finishSample;
  ctx.save();
  ctx.translate(fin.x, fin.y);
  ctx.rotate(fin.angle);
  const cols = 4;
  const rows = 14;
  const cellW = 9;
  const cellH = (track.roadHalfWidth * 2 - 6) / rows;
  const startX = -(cols * cellW) * 0.5;
  const startY = -track.roadHalfWidth + 3;

  // High-contrast crisp border backing
  ctx.fillStyle = '#0b1018';
  ctx.fillRect(startX - 4, startY - 2, cols * cellW + 8, track.roadHalfWidth * 2 - 2);

  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#ffffff' : '#11161f';
      ctx.fillRect(startX + c * cellW, startY + r * cellH, cellW, cellH + 0.5);
    }
  }

  // Painted START / FINISH tarmac stenciling just before the checkered strip
  ctx.save();
  ctx.rotate(-Math.PI * 0.5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.font = '900 13px "Avenir Next", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH', 0, startX - 15);
  ctx.restore();
  ctx.restore();

  // Paddock & team garage roof strip along the northern straight on Solaris Harbor
  if (theme.type === 'harbor') {
    ctx.save();
    ctx.translate(1740, 1650);
    ctx.fillStyle = theme.shadowColor;
    ctx.fillRect(-230 + 10, -24 + 10, 460, 48);
    ctx.fillStyle = '#eef3f7';
    ctx.beginPath();
    ctx.roundRect(-230, -24, 460, 48, 6);
    ctx.fill();
    ctx.fillStyle = '#1f6feb';
    ctx.fillRect(-230, 14, 460, 10);
    for (let gx = -205; gx <= 185; gx += 65) {
      ctx.fillStyle = '#c9d4e0';
      ctx.fillRect(gx, -16, 48, 22);
    }
    ctx.fillStyle = '#132234';
    ctx.font = '800 11px "Avenir Next", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SOLARIS PADDOCK · PIT GARAGES', 0, -5);
    ctx.restore();
  }

  // 7. Grandstands, foliage & night floodlight illumination pools
  for (const stand of track.scenery.grandstands || []) {
    drawGrandstand(ctx, stand, theme, rng);
  }
  drawSceneryFoliageAndRocks(ctx, track, rng);

  if (theme.type === 'night' && track.scenery.floodlights) {
    for (const fl of track.scenery.floodlights) {
      const grad = ctx.createRadialGradient(fl.x, fl.y, 12, fl.x, fl.y, 260);
      grad.addColorStop(0, 'rgba(130, 225, 255, 0.24)');
      grad.addColorStop(0.5, 'rgba(70, 175, 255, 0.08)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, 260, 0, Math.PI * 2);
      ctx.fill();

      // Tower mast
      ctx.fillStyle = '#d7f4ff';
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return canvas;
}

export function getBakedTrackCanvas(track) {
  let cached = bakedTrackCache.get(track.id);
  if (!cached) {
    cached = bakeTrackCanvas(track);
    bakedTrackCache.set(track.id, cached);
  }
  return cached;
}

export function renderTrackWorld(ctx, track) {
  const baked = getBakedTrackCanvas(track);
  ctx.drawImage(baked, 0, 0);
}

export function renderOverheadGantry(ctx, track, countdownLights, racePhase) {
  const fin = track.finishSample;
  const span = track.roadHalfWidth + track.curbWidth + 24;
  // Offset bridge 38px forward of the checkered line so both the painted checkered strip and overhead arch stay unobstructed
  const bridgeOffset = 38;

  ctx.save();
  ctx.translate(fin.x + fin.tx * bridgeOffset, fin.y + fin.ty * bridgeOffset);
  ctx.rotate(fin.angle);

  // Cast gantry shadow onto tarmac
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.fillRect(-3, -span, 20, span * 2);

  // Left & right support pylons
  ctx.fillStyle = '#1b2432';
  ctx.fillRect(-14, -span - 14, 28, 22);
  ctx.fillRect(-14, span - 8, 28, 22);
  ctx.fillStyle = track.theme.accent;
  ctx.fillRect(-14, -span - 14, 28, 5);
  ctx.fillRect(-14, span + 9, 28, 5);

  // Overhead span truss bridge
  ctx.fillStyle = '#111824';
  ctx.fillRect(-11, -span, 22, span * 2);
  ctx.strokeStyle = track.theme.accent;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(-11, -span, 22, span * 2);

  // Five-light race start LED bar integrated right into the overhead gantry
  const lightSpacing = 22;
  for (let i = 0; i < 5; i++) {
    const ly = (i - 2) * lightSpacing;
    let color = '#2a3444';
    let glow = null;
    if (racePhase === 'countdown' && i < countdownLights) {
      color = '#ff2b3a';
      glow = 'rgba(255, 43, 58, 0.72)';
    } else if (racePhase === 'racing') {
      color = '#1ee38b';
      glow = 'rgba(30, 227, 139, 0.45)';
    } else if (racePhase === 'finished') {
      color = i % 2 === 0 ? '#ffffff' : '#ffcf33';
      glow = 'rgba(255, 207, 51, 0.55)';
    }

    if (glow) {
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, ly, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, ly, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rotated gantry banner title on the bridge edge
  ctx.save();
  ctx.rotate(-Math.PI * 0.5);
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '800 10px "Avenir Next", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH', -span + 32, 0);
  ctx.fillText('APEX GP', span - 32, 0);
  ctx.restore();

  ctx.restore();
}
