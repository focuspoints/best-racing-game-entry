export const WORLD_WIDTH = 3400;
export const WORLD_HEIGHT = 2300;
export const TOTAL_LAPS = 3;

const TRACK_BLUEPRINTS = [
  {
    id: 'solaris-harbor',
    name: 'SOLARIS HARBOR GP',
    subtitle: 'Mediterranean Marina Circuit',
    difficulty: 'BALANCED',
    roadHalfWidth: 74,
    curbWidth: 12,
    runoffWidth: 46,
    barrierWidth: 14,
    theme: {
      type: 'harbor',
      groundBase: '#4c8c5c',
      groundAccent: '#3d784c',
      waterDeep: '#0d5e7a',
      waterMid: '#15819e',
      waterShore: '#5cc8d4',
      asphalt: '#2f353f',
      asphaltEdge: '#3e4552',
      groove: 'rgba(15, 18, 24, 0.28)',
      curbA: '#e84338',
      curbB: '#f7f8fa',
      runoff: '#d8c59e',
      runoffSpeck: '#b8a27a',
      wallA: '#f2f5f8',
      wallB: '#d93d32',
      accent: '#27c5e8',
      shadowColor: 'rgba(10, 22, 34, 0.28)',
      ambientLight: 1.0,
      headlights: false,
    },
    controlPoints: [
      { x: 1420, y: 1860 },
      { x: 2060, y: 1860 },
      { x: 2680, y: 1810 },
      { x: 2980, y: 1480 },
      { x: 2880, y: 1040 },
      { x: 2450, y: 920 },
      { x: 2590, y: 550 },
      { x: 2180, y: 310 },
      { x: 1580, y: 360 },
      { x: 1280, y: 650 },
      { x: 860, y: 380 },
      { x: 430, y: 590 },
      { x: 420, y: 1090 },
      { x: 840, y: 1210 },
      { x: 520, y: 1620 },
      { x: 920, y: 1860 },
    ],
    scenery: {
      waterPolygons: [
        [
          { x: 1320, y: 920 },
          { x: 1960, y: 840 },
          { x: 2220, y: 1180 },
          { x: 2340, y: 1490 },
          { x: 1680, y: 1560 },
          { x: 1180, y: 1420 },
          { x: 1130, y: 1120 },
        ],
        [
          { x: 0, y: 2040 },
          { x: 3400, y: 2040 },
          { x: 3400, y: 2300 },
          { x: 0, y: 2300 },
        ],
      ],
      grandstands: [
        { x: 1680, y: 1995, angle: 0, length: 420, depth: 52 },
        { x: 2150, y: 1995, angle: 0, length: 280, depth: 48 },
        { x: 1920, y: 235, angle: 0.08, length: 280, depth: 46 },
        { x: 3090, y: 1340, angle: -1.45, length: 250, depth: 46 },
      ],
      yachts: [
        { x: 1520, y: 1180, angle: 0.45, size: 1.15 },
        { x: 1840, y: 1270, angle: -0.3, size: 1.0 },
        { x: 2020, y: 1380, angle: 0.8, size: 0.9 },
        { x: 1380, y: 1340, angle: -0.7, size: 0.85 },
        { x: 1180, y: 2150, angle: 0.14, size: 1.3 },
        { x: 1540, y: 2175, angle: -0.1, size: 1.25 },
        { x: 1920, y: 2145, angle: 0.18, size: 1.2 },
        { x: 2340, y: 2165, angle: -0.15, size: 1.15 },
      ],
      lighthouse: { x: 1090, y: 890 },
    },
  },
  {
    id: 'amber-canyon',
    name: 'AMBER CANYON LOOP',
    subtitle: 'Red-Rock Mesa Hairpins',
    difficulty: 'TECHNICAL',
    roadHalfWidth: 70,
    curbWidth: 12,
    runoffWidth: 52,
    barrierWidth: 14,
    theme: {
      type: 'canyon',
      groundBase: '#c97b4b',
      groundAccent: '#b06338',
      mesaTop: '#9c4c2a',
      mesaRim: '#e39e6d',
      asphalt: '#343033',
      asphaltEdge: '#474145',
      groove: 'rgba(18, 13, 14, 0.3)',
      curbA: '#f29f24',
      curbB: '#fff4dc',
      runoff: '#e2b580',
      runoffSpeck: '#ba8956',
      wallA: '#f7e6cf',
      wallB: '#d95326',
      accent: '#ff9e2c',
      shadowColor: 'rgba(54, 21, 10, 0.34)',
      ambientLight: 0.96,
      headlights: false,
    },
    controlPoints: [
      { x: 1380, y: 1890 },
      { x: 2100, y: 1890 },
      { x: 2780, y: 1830 },
      { x: 3030, y: 1410 },
      { x: 2660, y: 1110 },
      { x: 2130, y: 1270 },
      { x: 1850, y: 950 },
      { x: 2450, y: 740 },
      { x: 2770, y: 430 },
      { x: 2180, y: 270 },
      { x: 1490, y: 420 },
      { x: 1120, y: 790 },
      { x: 750, y: 420 },
      { x: 370, y: 660 },
      { x: 440, y: 1210 },
      { x: 920, y: 1390 },
      { x: 520, y: 1760 },
      { x: 940, y: 1890 },
    ],
    scenery: {
      mesas: [
        { x: 1460, y: 1290, rx: 220, ry: 150, rot: -0.2 },
        { x: 2960, y: 820, rx: 190, ry: 135, rot: 0.35 },
        { x: 1180, y: 240, rx: 230, ry: 110, rot: 0.12 },
        { x: 240, y: 1580, rx: 170, ry: 210, rot: -0.15 },
      ],
      grandstands: [
        { x: 1710, y: 2020, angle: 0, length: 440, depth: 50 },
        { x: 2410, y: 1995, angle: -0.05, length: 240, depth: 46 },
        { x: 2260, y: 190, angle: 0.08, length: 270, depth: 44 },
      ],
    },
  },
  {
    id: 'kigen-night',
    name: 'KIGEN NIGHT CIRCUIT',
    subtitle: 'Floodlit Twilight Touge GP',
    difficulty: 'HIGH SPEED',
    roadHalfWidth: 72,
    curbWidth: 12,
    runoffWidth: 44,
    barrierWidth: 14,
    theme: {
      type: 'night',
      groundBase: '#131b26',
      groundAccent: '#1b2636',
      waterDeep: '#0a1220',
      asphalt: '#202633',
      asphaltEdge: '#2f384a',
      groove: 'rgba(8, 11, 18, 0.45)',
      curbA: '#ff3666',
      curbB: '#d9f4ff',
      runoff: '#1b2433',
      runoffSpeck: '#2a374d',
      wallA: '#28364a',
      wallB: '#00e5ff',
      accent: '#00e5ff',
      accentAlt: '#ff3666',
      shadowColor: 'rgba(0, 0, 0, 0.48)',
      ambientLight: 0.72,
      headlights: true,
    },
    controlPoints: [
      { x: 1360, y: 1870 },
      { x: 2060, y: 1870 },
      { x: 2800, y: 1840 },
      { x: 3030, y: 1410 },
      { x: 2680, y: 960 },
      { x: 2920, y: 500 },
      { x: 2380, y: 290 },
      { x: 1890, y: 560 },
      { x: 1520, y: 310 },
      { x: 940, y: 360 },
      { x: 420, y: 640 },
      { x: 600, y: 1040 },
      { x: 1180, y: 1050 },
      { x: 1060, y: 1460 },
      { x: 490, y: 1520 },
      { x: 620, y: 1860 },
    ],
    scenery: {
      floodlights: [
        { x: 1550, y: 1710 },
        { x: 1960, y: 1710 },
        { x: 2450, y: 1690 },
        { x: 2860, y: 1210 },
        { x: 2460, y: 520 },
        { x: 1700, y: 520 },
        { x: 740, y: 540 },
        { x: 840, y: 1280 },
        { x: 920, y: 1710 },
      ],
      grandstands: [
        { x: 1690, y: 2000, angle: 0, length: 460, depth: 52 },
        { x: 2300, y: 1995, angle: 0, length: 280, depth: 46 },
        { x: 1260, y: 245, angle: -0.05, length: 290, depth: 46 },
      ],
    },
  },
];

function catmullRomPoint(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function buildTrackGeometry(blueprint) {
  const pts = blueprint.controlPoints;
  const n = pts.length;
  const raw = [];
  const subSteps = 32;

  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let s = 0; s < subSteps; s++) {
      raw.push(catmullRomPoint(p0, p1, p2, p3, s / subSteps));
    }
  }

  // Arc-length table for uniform resampling
  const cumLen = [0];
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1];
    const b = raw[i % raw.length];
    cumLen.push(cumLen[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const totalLength = cumLen[raw.length];
  const sampleCount = 640;
  const stepDist = totalLength / sampleCount;

  const samples = [];
  let rawIdx = 0;
  for (let i = 0; i < sampleCount; i++) {
    const targetS = i * stepDist;
    while (rawIdx < raw.length - 1 && cumLen[rawIdx + 1] < targetS) {
      rawIdx++;
    }
    const segStart = cumLen[rawIdx];
    const segEnd = cumLen[rawIdx + 1];
    const frac = segEnd > segStart ? (targetS - segStart) / (segEnd - segStart) : 0;
    const a = raw[rawIdx];
    const b = raw[(rawIdx + 1) % raw.length];
    samples.push({
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac,
      s: targetS,
      tx: 1,
      ty: 0,
      nx: 0,
      ny: 1,
      angle: 0,
      curvature: 0,
      recommendedSpeed: 1,
    });
  }

  // Tangents, normals, angles, and signed curvature
  for (let i = 0; i < sampleCount; i++) {
    const prev = samples[(i - 1 + sampleCount) % sampleCount];
    const next = samples[(i + 1) % sampleCount];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    samples[i].tx = tx;
    samples[i].ty = ty;
    samples[i].nx = -ty;
    samples[i].ny = tx;
    samples[i].angle = Math.atan2(ty, tx);
  }

  for (let i = 0; i < sampleCount; i++) {
    const prev = samples[(i - 3 + sampleCount) % sampleCount];
    const next = samples[(i + 3) % sampleCount];
    let dAngle = next.angle - prev.angle;
    while (dAngle > Math.PI) dAngle -= Math.PI * 2;
    while (dAngle < -Math.PI) dAngle += Math.PI * 2;
    const span = stepDist * 6;
    samples[i].curvature = dAngle / span;
  }

  // Smooth curvature and compute braking zones + corner apexes
  const smoothCurv = new Float64Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    let sum = 0;
    for (let k = -4; k <= 4; k++) {
      sum += samples[(i + k + sampleCount) % sampleCount].curvature;
    }
    smoothCurv[i] = sum / 9;
  }
  for (let i = 0; i < sampleCount; i++) {
    samples[i].curvature = smoothCurv[i];
    const absK = Math.abs(smoothCurv[i]);
    // Normalized recommended speed fraction (0.42 for tight hairpins, 1.0 for straights)
    samples[i].recommendedSpeed = Math.max(0.42, Math.min(1.0, 1.0 / (1.0 + absK * 280)));
  }

  // Detect major corner braking zones for trackside 100m/50m markers and dark rubber grooves
  const brakeMarkers = [];
  const apexes = [];
  let i = 0;
  while (i < sampleCount) {
    if (Math.abs(samples[i].curvature) > 0.0024) {
      let peakIdx = i;
      let peakVal = Math.abs(samples[i].curvature);
      while (i < sampleCount && Math.abs(samples[i].curvature) > 0.0017) {
        if (Math.abs(samples[i].curvature) > peakVal) {
          peakVal = Math.abs(samples[i].curvature);
          peakIdx = i;
        }
        i++;
      }
      if (peakVal > 0.0027) {
        const apexSample = samples[peakIdx];
        const turnSign = apexSample.curvature > 0 ? 1 : -1;
        apexes.push({ index: peakIdx, s: apexSample.s, curvature: apexSample.curvature, turnSign });
        const idx100 = (peakIdx - 24 + sampleCount) % sampleCount;
        const idx50 = (peakIdx - 14 + sampleCount) % sampleCount;
        // Skip markers that land directly on the start/finish gantry area
        if (idx100 > 26 && idx100 < sampleCount - 28) {
          brakeMarkers.push({ sampleIndex: idx100, label: '100', side: -turnSign });
          brakeMarkers.push({ sampleIndex: idx50, label: '50', side: -turnSign });
        }
      }
    } else {
      i++;
    }
  }

  // Build spatial grid for O(1) track surface queries
  const cellSize = 150;
  const gridCols = Math.ceil(WORLD_WIDTH / cellSize) + 2;
  const gridRows = Math.ceil(WORLD_HEIGHT / cellSize) + 2;
  const grid = new Map();
  for (let idx = 0; idx < sampleCount; idx++) {
    const sp = samples[idx];
    const cx = Math.floor(sp.x / cellSize);
    const cy = Math.floor(sp.y / cellSize);
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const key = (cx + ox) + (cy + oy) * gridCols;
        let bucket = grid.get(key);
        if (!bucket) {
          bucket = [];
          grid.set(key, bucket);
        }
        bucket.push(idx);
      }
    }
  }

  // Compute bounding box for minimap projection
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const sp of samples) {
    if (sp.x < minX) minX = sp.x;
    if (sp.x > maxX) maxX = sp.x;
    if (sp.y < minY) minY = sp.y;
    if (sp.y > maxY) maxY = sp.y;
  }

  // Start/Finish line placed cleanly along the first straight (index 20)
  const finishIndex = 20;
  const finishSample = samples[finishIndex];

  return {
    ...blueprint,
    samples,
    sampleCount,
    stepDist,
    totalLength,
    brakeMarkers,
    apexes,
    finishIndex,
    finishS: finishSample.s,
    finishSample,
    bounds: { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY },
    spatialGrid: { cellSize, gridCols, gridRows, grid },
  };
}

export const TRACKS = TRACK_BLUEPRINTS.map(buildTrackGeometry);

export function getTrackById(id) {
  return TRACKS.find((t) => t.id === id) || TRACKS[0];
}

export function getSampleAtDistance(track, s) {
  const wrapped = ((s % track.totalLength) + track.totalLength) % track.totalLength;
  const f = wrapped / track.stepDist;
  const i0 = Math.floor(f) % track.sampleCount;
  const i1 = (i0 + 1) % track.sampleCount;
  const t = f - Math.floor(f);
  const a = track.samples[i0];
  const b = track.samples[i1];
  const tx = a.tx + (b.tx - a.tx) * t;
  const ty = a.ty + (b.ty - a.ty) * t;
  const tLen = Math.hypot(tx, ty) || 1;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    tx: tx / tLen,
    ty: ty / tLen,
    nx: -ty / tLen,
    ny: tx / tLen,
    angle: Math.atan2(ty, tx),
    curvature: a.curvature + (b.curvature - a.curvature) * t,
    recommendedSpeed: a.recommendedSpeed + (b.recommendedSpeed - a.recommendedSpeed) * t,
    s: wrapped,
    index: i0,
  };
}

export function queryTrackSurface(track, x, y, hintIndex = -1) {
  const { samples, sampleCount, spatialGrid } = track;
  let bestIdx = 0;
  let bestDistSq = Infinity;

  // Fast local window search when hintIndex is valid
  if (hintIndex >= 0 && hintIndex < sampleCount) {
    for (let offset = -14; offset <= 14; offset++) {
      const idx = (hintIndex + offset + sampleCount) % sampleCount;
      const sp = samples[idx];
      const dx = x - sp.x;
      const dy = y - sp.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = idx;
      }
    }
  }

  // Fallback to spatial hash if far from hint or no hint given
  if (bestDistSq > 140 * 140) {
    const cx = Math.floor(x / spatialGrid.cellSize);
    const cy = Math.floor(y / spatialGrid.cellSize);
    const bucket = spatialGrid.grid.get(cx + cy * spatialGrid.gridCols);
    if (bucket && bucket.length > 0) {
      for (let i = 0; i < bucket.length; i++) {
        const idx = bucket[i];
        const sp = samples[idx];
        const dx = x - sp.x;
        const dy = y - sp.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = idx;
        }
      }
    } else {
      for (let idx = 0; idx < sampleCount; idx++) {
        const sp = samples[idx];
        const dx = x - sp.x;
        const dy = y - sp.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = idx;
        }
      }
    }
  }

  const sp = samples[bestIdx];
  const dx = x - sp.x;
  const dy = y - sp.y;
  const along = dx * sp.tx + dy * sp.ty;
  const lateral = dx * sp.nx + dy * sp.ny;
  const absLat = Math.abs(lateral);

  let surface = 'asphalt';
  if (absLat > track.roadHalfWidth + track.curbWidth + track.runoffWidth) {
    surface = 'barrier';
  } else if (absLat > track.roadHalfWidth + track.curbWidth) {
    surface = 'gravel';
  } else if (absLat > track.roadHalfWidth - 2) {
    surface = 'curb';
  }

  const s = ((sp.s + along) % track.totalLength + track.totalLength) % track.totalLength;
  return {
    sampleIndex: bestIdx,
    sample: sp,
    s,
    lateral,
    absLat,
    surface,
    maxWallOffset: track.roadHalfWidth + track.curbWidth + track.runoffWidth,
  };
}

export function getProgressFromFinish(track, s) {
  return ((s - track.finishS) % track.totalLength + track.totalLength) % track.totalLength;
}

export function getStartingGridSlot(track, slotIndex) {
  // Staggered 2-wide F1-style starting grid with clean spacing behind the checkered line
  const row = Math.floor(slotIndex / 2);
  const col = slotIndex % 2;
  const distBehind = 62 + row * 74 + col * 28;
  const lateral = col === 0 ? -track.roadHalfWidth * 0.42 : track.roadHalfWidth * 0.42;
  const s = track.finishS - distBehind;
  const sample = getSampleAtDistance(track, s);
  return {
    x: sample.x + sample.nx * lateral,
    y: sample.y + sample.ny * lateral,
    angle: sample.angle,
    s: sample.s,
    sampleIndex: sample.index,
    lateral,
  };
}
