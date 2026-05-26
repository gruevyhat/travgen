const INK = 'rgba(144, 255, 221, 0.98)';
const GRID = 'rgba(172, 225, 232, 0.5)';
const GRID_FAINT = 'rgba(172, 225, 232, 0.28)';
const MUTED = 'rgba(158, 215, 213, 0.62)';
const FAINT = 'rgba(158, 215, 213, 0.18)';
const LAND_SURFACE = 'rgba(64, 190, 79, 0.42)';
const LAND = 'rgba(116, 255, 111, 0.12)';
const LAND_STROKE = 'rgba(134, 255, 111, 0.96)';
const WATER = 'rgba(55, 137, 165, 0.34)';
const WATER_BODY = 'rgba(1, 6, 8, 0.86)';
const WATER_BODY_STROKE = 'rgba(66, 190, 204, 0.86)';
const CITY = 'rgba(255, 242, 205, 0.98)';
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function numeric(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  hash += hash << 13;
  hash ^= hash >>> 7;
  hash += hash << 3;
  hash ^= hash >>> 17;
  hash += hash << 5;
  return hash >>> 0;
}

function rngFor(world, salt = '') {
  let state = hashString(`${world?.seed ?? ''}|${world?.name ?? ''}|${world?.upp ?? ''}|${salt}`) || 1;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function randomBetween(random, min, max) {
  return min + random() * (max - min);
}

function worldKind(world) {
  const tradeCodes = world?.tradeCodes ?? [];
  const hydro = numeric(world?.hydrographics);
  const atmosphere = numeric(world?.atmosphere);
  const population = numeric(world?.population);
  if (numeric(world?.size) === 0 || tradeCodes.includes('Asteroid')) return 'planetoid belt';
  if (hydro === 10 || tradeCodes.includes('Water World')) return 'water world';
  if (hydro === 0 || tradeCodes.includes('Desert')) return 'desert world';
  if (atmosphere <= 1 || tradeCodes.includes('Vacuum')) return 'airless world';
  if (atmosphere >= 10) return 'exotic atmosphere';
  if (tradeCodes.includes('Agricultural')) return 'garden world';
  if (tradeCodes.includes('Industrial') || population >= 9) return 'industrial world';
  if (hydro <= 3) return 'arid world';
  if (hydro >= 7) return 'oceanic world';
  return 'temperate world';
}

export function buildWorldSchematicProfile(world) {
  const size = clamp(numeric(world?.size), 0, 10);
  const atmosphere = clamp(numeric(world?.atmosphere), 0, 15);
  const hydrographics = clamp(numeric(world?.hydrographics), 0, 10);
  const population = clamp(numeric(world?.population), 0, 10);
  const techLevel = clamp(numeric(world?.techLevel), 0, 18);
  const waterCoverage = hydrographics / 10;
  const landCoverage = size === 0 ? 0 : clamp(1 - waterCoverage, 0.04, 0.96);
  const visualLandCoverage = size === 0 ? 0 : clamp(landCoverage, 0.18, 0.96);
  const landDominant = size > 0 && hydrographics <= 8;
  const surfaceFeatureKind = landDominant ? 'water' : 'land';
  const surfaceFeatureCoverage = size === 0
    ? 0
    : surfaceFeatureKind === 'water'
      ? clamp(waterCoverage * 0.55, hydrographics === 0 ? 0 : 0.03, 0.48)
      : landCoverage;
  return {
    kind: worldKind(world),
    size,
    atmosphere,
    hydrographics,
    population,
    techLevel,
    radius: size === 0 ? 0 : 42 + size * 1.6,
    atmosphereShell: atmosphere === 0 ? 0 : clamp(3.5 + atmosphere * 0.45, 4, 10),
    waterCoverage,
    landCoverage,
    visualLandCoverage,
    surfaceMode: landDominant ? 'land-dominant' : 'water-dominant',
    surfaceFeatureKind,
    surfaceFeatureCoverage,
    cityCount: population <= 3 ? 0 : clamp(Math.round((population - 2) * 1.25), 2, 10),
    tainted: /tainted|exotic|corrosive|insidious/i.test(world?.atmosphereDesc ?? ''),
  };
}

function normalizeDeltaLongitude(value) {
  const normalized = ((value + 540) % 360) - 180;
  return normalized === -180 ? 180 : normalized;
}

function normalizeLongitude(value) {
  return normalizeDeltaLongitude(value);
}

export function projectOrthographic(lon, lat, centerLon = 0, centerLat = 0, radius = 300) {
  const lambda = normalizeDeltaLongitude(lon - centerLon) * RAD;
  const phi = lat * RAD;
  const phi0 = centerLat * RAD;
  const visible = Math.sin(phi0) * Math.sin(phi)
    + Math.cos(phi0) * Math.cos(phi) * Math.cos(lambda);

  if (visible < 0) return null;

  const x = radius * Math.cos(phi) * Math.sin(lambda);
  const y = -radius * (
    Math.cos(phi0) * Math.sin(phi)
    - Math.sin(phi0) * Math.cos(phi) * Math.cos(lambda)
  );

  return { x, y };
}

function formatCoord(value) {
  return value.toFixed(1).replace(/\.0$/, '');
}

function projectedLine(points, centerLon, radius) {
  let d = '';
  let drawing = false;

  for (const [lon, lat] of points) {
    const point = projectOrthographic(lon, lat, centerLon, 0, radius);

    if (!point) {
      drawing = false;
      continue;
    }

    d += drawing
      ? ` L ${formatCoord(point.x)} ${formatCoord(point.y)}`
      : ` M ${formatCoord(point.x)} ${formatCoord(point.y)}`;
    drawing = true;
  }

  return d.trim();
}

function smoothClosedPath(points) {
  if (points.length < 3) return '';
  const midpoints = points.map((point, index) => {
    const next = points[(index + 1) % points.length];
    return [(point[0] + next[0]) / 2, (point[1] + next[1]) / 2];
  });
  const lastMidpoint = midpoints[midpoints.length - 1];
  let d = `M ${formatCoord(lastMidpoint[0])} ${formatCoord(lastMidpoint[1])}`;
  for (let index = 0; index < points.length; index++) {
    const point = points[index];
    const midpoint = midpoints[index];
    d += ` Q ${formatCoord(point[0])} ${formatCoord(point[1])} ${formatCoord(midpoint[0])} ${formatCoord(midpoint[1])}`;
  }
  return `${d} Z`;
}

function projectedClosedPath(points, centerLon, radius) {
  const projected = points
    .map(([lon, lat]) => projectOrthographic(lon, lat, centerLon, 0, radius))
    .filter(Boolean)
    .map((point) => [point.x, point.y]);
  if (projected.length < 4) return '';
  return smoothClosedPath(projected);
}

function boxForPoints(points, padding = 0) {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return {
    x: minX - padding,
    y: minY - padding,
    w: maxX - minX + padding * 2,
    h: maxY - minY + padding * 2,
  };
}

function boxesOverlap(a, b, padding = 0) {
  const ax1 = a.x - padding;
  const ay1 = a.y - padding;
  const ax2 = a.x + a.w + padding;
  const ay2 = a.y + a.h + padding;
  const bx1 = b.x - padding;
  const by1 = b.y - padding;
  const bx2 = b.x + b.w + padding;
  const by2 = b.y + b.h + padding;
  return ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
}

function angularDistance(a, b) {
  const difference = Math.abs(a - b) % (Math.PI * 2);
  return Math.min(difference, Math.PI * 2 - difference);
}

function buildCoastScreenPoints(cx, cy, rx, ry, rotation, random) {
  const points = [];
  const count = 30;
  const phaseA = random() * Math.PI * 2;
  const phaseB = random() * Math.PI * 2;
  const phaseC = random() * Math.PI * 2;
  const capes = Array.from({ length: 4 }, () => ({
    angle: random() * Math.PI * 2,
    strength: 0.14 + random() * 0.22,
    width: 0.18 + random() * 0.22,
  }));
  const bays = Array.from({ length: 3 }, () => ({
    angle: random() * Math.PI * 2,
    strength: 0.1 + random() * 0.2,
    width: 0.16 + random() * 0.24,
  }));
  const cosRot = Math.cos(rotation);
  const sinRot = Math.sin(rotation);

  for (let index = 0; index < count; index++) {
    const angle = (Math.PI * 2 * index) / count;
    let stretch = 0.96
      + Math.sin(angle * 2 + phaseA) * 0.18
      + Math.cos(angle * 3 + phaseB) * 0.12
      + Math.sin(angle * 5 + phaseC) * 0.08
      + (random() - 0.5) * 0.08;

    for (const cape of capes) {
      const distance = angularDistance(angle, cape.angle);
      stretch += cape.strength * Math.exp(-(distance * distance) / (2 * cape.width * cape.width));
    }

    for (const bay of bays) {
      const distance = angularDistance(angle, bay.angle);
      stretch -= bay.strength * Math.exp(-(distance * distance) / (2 * bay.width * bay.width));
    }

    stretch = clamp(stretch, 0.58, 1.46);

    const localX = Math.cos(angle) * rx * stretch;
    const localY = Math.sin(angle) * ry * stretch * (0.94 + Math.sin(angle * 2 + phaseB) * 0.1);
    const x = cx + localX * cosRot - localY * sinRot;
    const y = cy + localX * sinRot + localY * cosRot;
    points.push([x, y]);
  }

  return points;
}

function surfaceFeatureTarget(profile, random) {
  const coverage = profile.surfaceFeatureCoverage;
  if (coverage <= 0) return 0;
  const minimum = profile.surfaceFeatureKind === 'water' ? 1 : 3;
  const maximum = profile.surfaceFeatureKind === 'water' ? 9 : 10;
  const base = 2 + Math.floor(coverage * 9);
  return clamp(base + Math.floor(random() * 3) - 1, minimum, maximum);
}

function surfaceFeatureSizeRange(profile) {
  const coverage = profile.surfaceFeatureCoverage;
  return {
    lonMin: 6 + coverage * 22,
    lonMax: 13 + coverage * 52,
    latMin: 3 + coverage * 12,
    latMax: 7 + coverage * 26,
  };
}

function buildCoastGeoPoints(centerLon, centerLat, lonRadius, latRadius, rotation, random) {
  const localPoints = buildCoastScreenPoints(0, 0, lonRadius, latRadius, rotation, random);
  const latitudeScale = Math.max(0.38, Math.cos(centerLat * RAD));
  return localPoints.map(([x, y]) => [
    normalizeLongitude(centerLon + x / latitudeScale),
    clamp(centerLat + y, -78, 78),
  ]);
}

function projectSurfaceFeature(feature, profile, hemisphere) {
  const projected = feature.geoPoints
    .map(([lon, lat]) => projectOrthographic(lon, lat, hemisphere.centerLon, 0, profile.radius))
    .filter(Boolean)
    .map((point) => [point.x, point.y]);

  if (projected.length < 4) return null;

  const rawBox = boxForPoints(projected);
  if (rawBox.w < 7 || rawBox.h < 7) return null;

  const box = boxForPoints(projected, 3.5);

  return {
    id: `${hemisphere.key}-${feature.id}`,
    sourceId: feature.id,
    kind: feature.kind,
    hemisphere: hemisphere.key,
    path: smoothClosedPath(projected),
    geoPoints: feature.geoPoints,
    box,
    center: {
      x: +(box.x + box.w / 2).toFixed(1),
      y: +(box.y + box.h / 2).toFixed(1),
    },
    markerRadiusX: Math.max(4, box.w * 0.28),
    markerRadiusY: Math.max(3, box.h * 0.26),
    edgeWrap: feature.edgeWrap,
  };
}

function buildCandidateSurfaceFeature(random, profile, index, target, attempt, forceEdgeWrap) {
  const range = surfaceFeatureSizeRange(profile);
  const shrink = attempt < 56 ? 1 : attempt < 96 ? 0.84 : 0.7;
  const edgeWrap = forceEdgeWrap || (profile.surfaceFeatureCoverage >= 0.2 && index > 0 && random() < 0.1);
  const edgeScale = edgeWrap ? 2.1 : 1;
  const lonRadius = randomBetween(random, range.lonMin, range.lonMax) * shrink * edgeScale;
  const latRadius = randomBetween(random, range.latMin, range.latMax) * shrink;
  const boundary = random() < 0.5 ? 90 : -90;
  const centerLon = edgeWrap
    ? normalizeLongitude(boundary + randomBetween(random, -5, 5))
    : normalizeLongitude(randomBetween(random, -178, 178));
  const latitudeBand = (index / Math.max(1, target - 1)) * 2 - 1;
  const centerLat = edgeWrap
    ? randomBetween(random, -30, 30)
    : clamp(latitudeBand * 44 + randomBetween(random, -18, 18), -56, 56);
  const rotation = randomBetween(random, -0.9, 0.9);
  return {
    id: `${profile.surfaceFeatureKind}-${index + 1}`,
    kind: profile.surfaceFeatureKind,
    centerLon,
    centerLat,
    edgeWrap,
    geoPoints: buildCoastGeoPoints(centerLon, centerLat, lonRadius, latRadius, rotation, random),
  };
}

function projectedVisibleFeatures(feature, profile, hemisphereSpecs) {
  return hemisphereSpecs
    .map((hemisphere) => projectSurfaceFeature(feature, profile, hemisphere))
    .filter(Boolean);
}

function buildWorldSurfaceFeatures(world, profile, hemisphereSpecs) {
  if (profile.size === 0) return [];
  const random = rngFor(world, 'global-land');
  const target = surfaceFeatureTarget(profile, random);
  const features = [];
  const placed = [];

  for (let index = 0; index < target; index++) {
    let accepted = null;
    let visibleMasses = [];
    const forceEdgeWrap = index === 0;

    for (let attempt = 0; attempt < 130 && !accepted; attempt++) {
      const candidate = buildCandidateSurfaceFeature(random, profile, index, target, attempt, forceEdgeWrap);
      const candidateVisibleMasses = projectedVisibleFeatures(candidate, profile, hemisphereSpecs);

      if (candidateVisibleMasses.length === 0) continue;
      if (forceEdgeWrap && candidateVisibleMasses.length < 2) continue;
      if (candidateVisibleMasses.some((candidateMass) => (
        placed.some((existingMass) => (
          existingMass.hemisphere === candidateMass.hemisphere
            && boxesOverlap(candidateMass.box, existingMass.box, attempt < 96 ? 1.5 : 0)
        ))
      ))) {
        continue;
      }

      accepted = candidate;
      visibleMasses = candidateVisibleMasses;
    }

    if (accepted) {
      features.push(accepted);
      placed.push(...visibleMasses);
    }
  }

  return features;
}

function buildPlanetoids(world) {
  const random = rngFor(world, 'belt');
  return Array.from({ length: 19 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 19 + (random() - 0.5) * 0.22;
    const orbit = 36 + random() * 70;
    const x = Math.cos(angle) * orbit;
    const y = Math.sin(angle) * orbit * (0.26 + random() * 0.18);
    const radius = 2.2 + random() * 5.2;
    return {
      id: `belt-${index + 1}`,
      path: smoothClosedPath(buildCoastScreenPoints(
        x,
        y,
        radius,
        radius * (0.64 + random() * 0.42),
        random() * Math.PI,
        random,
      )),
    };
  });
}

function buildHemisphereCityMarkers(world, profile, hemisphere, surfaceFeatures) {
  if (!profile.cityCount) return [];
  const random = rngFor(world, `cities-${hemisphere}`);
  const count = Math.max(1, Math.round(profile.cityCount / 2 + (random() - 0.5)));

  if (profile.surfaceFeatureKind === 'water') {
    const markers = [];
    const blocked = surfaceFeatures.map((feature) => feature.box);
    for (let attempt = 0; attempt < count * 80 && markers.length < count; attempt++) {
      const angle = random() * Math.PI * 2;
      const distance = Math.sqrt(random()) * profile.radius * 0.72;
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance;
      if (blocked.some((box) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h)) continue;
      markers.push({
        id: `${hemisphere}-city-${markers.length + 1}`,
        x: +x.toFixed(1),
        y: +y.toFixed(1),
      });
    }
    return markers;
  }

  if (surfaceFeatures.length === 0) return [];
  return Array.from({ length: count }, (_, index) => {
    const land = surfaceFeatures[index % surfaceFeatures.length];
    const angle = random() * Math.PI * 2;
    const offset = 0.18 + random() * 0.54;
    const x = land.center.x + Math.cos(angle) * land.markerRadiusX * offset;
    const y = land.center.y + Math.sin(angle) * land.markerRadiusY * offset;
    return {
      id: `${hemisphere}-city-${index + 1}`,
      x: +x.toFixed(1),
      y: +y.toFixed(1),
    };
  });
}

export function buildWorldSchematicData(world) {
  const profile = buildWorldSchematicProfile(world);
  const hemisphereSpecs = [
    { key: 'near', centerLon: 0 },
    { key: 'far', centerLon: 180 },
  ];

  if (profile.kind === 'planetoid belt') {
    const planetoids = buildPlanetoids(world);
    return {
      profile,
      continents: [],
      waterBodySources: [],
      hemispheres: [],
      belt: { key: 'belt', planetoids },
      surfaceFeatures: [],
      landMasses: [],
      waterBodies: [],
      cityMarkers: [],
      planetoids,
    };
  }

  const surfaceFeatureSources = buildWorldSurfaceFeatures(world, profile, hemisphereSpecs);
  const hemispheres = hemisphereSpecs.map((spec) => {
    const surfaceFeatures = surfaceFeatureSources
      .map((feature) => projectSurfaceFeature(feature, profile, spec))
      .filter(Boolean);
    return {
      ...spec,
      surfaceFeatures,
      landMasses: profile.surfaceFeatureKind === 'land' ? surfaceFeatures : [],
      waterBodies: profile.surfaceFeatureKind === 'water' ? surfaceFeatures : [],
      cityMarkers: buildHemisphereCityMarkers(world, profile, spec.key, surfaceFeatures),
      planetoids: [],
    };
  });
  const surfaceFeatures = hemispheres.flatMap((hemisphere) => hemisphere.surfaceFeatures);
  return {
    profile,
    surfaceFeatureSources,
    continents: profile.surfaceFeatureKind === 'land' ? surfaceFeatureSources : [],
    waterBodySources: profile.surfaceFeatureKind === 'water' ? surfaceFeatureSources : [],
    hemispheres,
    belt: null,
    surfaceFeatures,
    landMasses: hemispheres.flatMap((hemisphere) => hemisphere.landMasses),
    waterBodies: hemispheres.flatMap((hemisphere) => hemisphere.waterBodies),
    cityMarkers: hemispheres.flatMap((hemisphere) => hemisphere.cityMarkers ?? []),
    planetoids: [],
  };
}

function buildProjectedGrid(profile, centerLon) {
  const radius = profile.radius;
  const latitudes = [-70, -50, -30, 0, 30, 50, 70].map((lat) => {
    const points = [];
    for (let lon = centerLon - 180; lon <= centerLon + 180; lon += 3) {
      points.push([lon, lat]);
    }
    return {
      id: `lat-${lat}`,
      d: projectedLine(points, centerLon, radius),
      equator: lat === 0,
    };
  });
  const meridians = [];
  for (let offset = -90; offset <= 90; offset += 30) {
    const points = [];
    for (let lat = -90; lat <= 90; lat += 3) {
      points.push([centerLon + offset, lat]);
    }
    meridians.push({
      id: `lon-${offset}`,
      d: projectedLine(points, centerLon, radius),
      prime: offset === 0,
    });
  }
  return { latitudes, meridians };
}

function SchematicDefs({ idBase, data }) {
  const { profile } = data;
  return (
    <defs>
      <radialGradient id={`${idBase}-sphere`} cx="36%" cy="28%" r="72%">
        <stop offset="0%" stopColor="rgba(95, 202, 211, 0.42)" />
        <stop offset="54%" stopColor="rgba(22, 75, 94, 0.26)" />
        <stop offset="100%" stopColor="rgba(5, 23, 32, 0.68)" />
      </radialGradient>
      <filter id={`${idBase}-glow`} x="-35%" y="-35%" width="170%" height="170%">
        <feGaussianBlur stdDeviation="2.2" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <pattern id={`${idBase}-scan`} width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M 1 0 V 6" stroke={INK} strokeWidth="1.4" opacity="0.24" />
      </pattern>
      {data.hemispheres.map((hemisphere) => (
        <clipPath key={hemisphere.key} id={`${idBase}-${hemisphere.key}-clip`}>
          <circle cx="0" cy="0" r={profile.radius} />
        </clipPath>
      ))}
    </defs>
  );
}

function Atmosphere({ profile, glowId }) {
  if (profile.atmosphereShell === 0) return null;
  const radius = profile.radius + profile.atmosphereShell;
  return (
    <circle
      cx="0"
      cy="0"
      r={radius}
      fill="none"
      stroke={INK}
      strokeWidth="1"
      strokeDasharray={profile.tainted ? '3 5' : '8 7'}
      opacity="0.42"
      filter={`url(#${glowId})`}
    />
  );
}

function GridLines({ profile, centerLon }) {
  const grid = buildProjectedGrid(profile, centerLon);
  return (
    <g fill="none">
      {grid.latitudes.map((line) => (
        <path
          key={line.id}
          data-kind="latitude-ring"
          d={line.d}
          stroke={line.equator ? GRID : GRID_FAINT}
          strokeWidth={line.equator ? '1.25' : '0.9'}
          opacity={line.equator ? '0.72' : '0.56'}
        />
      ))}
      {grid.meridians.map((line) => (
        <path
          key={line.id}
          data-kind="longitude-line"
          d={line.d}
          stroke={line.prime ? GRID : GRID_FAINT}
          strokeWidth={line.prime ? '1.1' : '0.82'}
          opacity={line.prime ? '0.58' : '0.44'}
        />
      ))}
    </g>
  );
}

function HudRings({ profile }) {
  const radius = profile.radius;
  return (
    <g fill="none" stroke={GRID_FAINT} strokeWidth="0.8">
      <circle data-kind="hud-ring" cx="0" cy="0" r={radius * 0.3} opacity="0.34" />
      <circle data-kind="hud-ring" cx="0" cy="0" r={radius * 0.56} opacity="0.24" />
      <circle data-kind="hud-ring" cx="0" cy="0" r={radius * 0.8} opacity="0.18" />
    </g>
  );
}

function CityMarkers({ markers, glowId }) {
  return (
    <g filter={`url(#${glowId})`}>
      {markers.map((city) => (
        <circle
          key={city.id}
          data-kind="city"
          cx={city.x}
          cy={city.y}
          r="2.2"
          fill={CITY}
          stroke="rgba(255, 95, 111, 0.92)"
          strokeWidth="0.9"
        />
      ))}
    </g>
  );
}

function PlanetHemisphere({ cx, cy, data, hemisphere, idBase }) {
  const { profile } = data;
  const waterOpacity = 0.14 + profile.waterCoverage * 0.28;
  const landDominant = profile.surfaceMode === 'land-dominant';
  const surfaceFill = landDominant ? LAND_SURFACE : WATER;
  const surfaceOpacity = landDominant ? 0.86 : waterOpacity;
  const clipId = `${idBase}-${hemisphere.key}-clip`;
  const glowId = `${idBase}-glow`;
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <Atmosphere profile={profile} glowId={glowId} />
      <circle
        cx="0"
        cy="0"
        r={profile.radius}
        fill={`url(#${idBase}-sphere)`}
        stroke={INK}
        strokeWidth="1"
        opacity="0.86"
      />
      <g clipPath={`url(#${clipId})`}>
        <circle
          data-kind="surface-base"
          data-surface-mode={profile.surfaceMode}
          cx="0"
          cy="0"
          r={profile.radius}
          fill={surfaceFill}
          fillOpacity={surfaceOpacity}
        />
        <HudRings profile={profile} />
        <GridLines profile={profile} centerLon={hemisphere.centerLon} />
        <g filter={`url(#${glowId})`}>
          {hemisphere.surfaceFeatures.map((feature) => (
            <path
              key={feature.id}
              data-kind={feature.kind === 'water' ? 'water-body' : 'continent'}
              data-source-id={feature.sourceId}
              data-edge-wrap={feature.edgeWrap ? 'true' : undefined}
              d={feature.path}
              fill={feature.kind === 'water' ? WATER_BODY : LAND}
              stroke={feature.kind === 'water' ? WATER_BODY_STROKE : LAND_STROKE}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
          ))}
        </g>
        <circle cx="0" cy="0" r={profile.radius} fill={`url(#${idBase}-scan)`} opacity="0.44" />
        <CityMarkers markers={hemisphere.cityMarkers ?? []} glowId={glowId} />
      </g>
      <circle
        cx="0"
        cy="0"
        r={profile.radius}
        fill="none"
        stroke={INK}
        strokeWidth="2.2"
        filter={`url(#${glowId})`}
      />
    </g>
  );
}

function PlanetoidBelt({ cx, cy, belt }) {
  return (
    <g data-kind="planetoid-belt" transform={`translate(${cx} ${cy})`}>
      <ellipse cx="0" cy="0" rx="116" ry="44" fill="none" stroke={MUTED} strokeWidth="1.2" />
      <ellipse cx="0" cy="0" rx="86" ry="31" fill="none" stroke={FAINT} strokeWidth="0.95" />
      <ellipse cx="0" cy="0" rx="52" ry="18" fill="none" stroke={FAINT} strokeWidth="0.75" />
      <g>
        {belt.planetoids.map((rock) => (
          <path
            key={rock.id}
            data-kind="planetoid"
            d={rock.path}
            fill="rgba(244,241,233,0.08)"
            stroke={LAND_STROKE}
            strokeWidth="1.1"
          />
        ))}
      </g>
    </g>
  );
}

export function WorldSchematic({ world }) {
  const data = buildWorldSchematicData(world);
  const { profile } = data;
  const centers = [{ x: 96, y: 92 }, { x: 244, y: 92 }];
  const idBase = `world-schematic-${hashString(`${world?.seed ?? ''}|${world?.name ?? ''}|${world?.upp ?? ''}`)}`;
  return (
    <svg
      viewBox="0 0 340 184"
      width="100%"
      style={{ display: 'block', width: '100%', maxWidth: '620px', height: 'auto', margin: '0 auto' }}
      role="img"
      aria-label={`${world?.name ?? 'World'} ${profile.kind} schematic`}
    >
      <SchematicDefs idBase={idBase} data={data} />
      {data.belt
        ? <PlanetoidBelt cx={170} cy={92} belt={data.belt} />
        : data.hemispheres.map((hemisphere, index) => {
          const center = centers[index];
          return (
            <PlanetHemisphere
              key={hemisphere.key}
              cx={center.x}
              cy={center.y}
              data={data}
              hemisphere={hemisphere}
              idBase={idBase}
            />
          );
        })}
    </svg>
  );
}
