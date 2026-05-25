import { useId } from 'react';

const HULL_FILL = '#0c1513';
const HULL_STROKE = 'rgba(169,194,188,0.52)';
const LABEL = 'rgba(219,205,161,0.85)';
const DIM = 'rgba(169,194,188,0.6)';
const FONT = '"SFMono-Regular",Consolas,monospace';

const STYLES = {
  bridge: { fill: 'rgba(50,90,155,0.28)',  stroke: 'rgba(100,150,215,0.45)' },
  cabin:  { fill: 'rgba(169,194,188,0.07)', stroke: 'rgba(169,194,188,0.3)'  },
  cargo:  { fill: 'rgba(45,120,65,0.22)',   stroke: 'rgba(80,175,100,0.4)'   },
  fuel:   { fill: 'rgba(78,58,130,0.22)',   stroke: 'rgba(125,100,200,0.4)'  },
  engine: { fill: 'rgba(150,50,38,0.28)',   stroke: 'rgba(200,100,80,0.45)'  },
  lounge: { fill: 'rgba(120,90,50,0.25)',   stroke: 'rgba(200,160,80,0.4)'   },
};

// One layout per ship type.
// sections: [{x,y,w,h,style,label?,sub?,noLabel?}]
//   noLabel — section is entirely in the tapered aft zone; fill shows, text is suppressed
// stateroomArea: {x,y,w,h,cols,rows}
// turretSlots: [{cx,cy}] — first N used based on ship.hardpoints
const LAYOUTS = {
  'Scout/Courier': {
    viewBox: '0 0 560 180',
    hullPath: 'M 25,90 L 95,20 L 502,20 L 550,58 L 550,122 L 502,160 L 95,160 Z',
    sections: [
      { x: 100, y: 23, w: 78,  h: 134, style: STYLES.bridge, label: 'BRIDGE' },
      { x: 370, y: 23, w: 47,  h: 65,  style: STYLES.cargo,  label: 'CARGO'  },
      { x: 370, y: 92, w: 47,  h: 65,  style: STYLES.fuel,   label: 'FUEL'   },
      { x: 421, y: 23, w: 78,  h: 134, style: STYLES.engine, label: 'DRIVES' },
    ],
    stateroomArea: { x: 182, y: 23, w: 184, h: 134, cols: 3, rows: 2 },
    turretSlots: [{ cx: 285, cy: 20 }],
  },
  'Free Trader': {
    viewBox: '0 0 600 200',
    hullPath: 'M 38,100 L 108,22 L 498,22 L 554,62 L 554,138 L 498,178 L 108,178 Z',
    sections: [
      { x: 111, y: 26, w: 75,  h: 148, style: STYLES.bridge, label: 'BRIDGE' },
      { x: 350, y: 26, w: 110, h: 148, style: STYLES.cargo,  label: 'CARGO'  },
      { x: 464, y: 26, w: 85,  h: 148, style: STYLES.engine, noLabel: true   },
    ],
    stateroomArea: { x: 190, y: 26, w: 156, h: 148, cols: 3, rows: 3 },
    turretSlots: [{ cx: 260, cy: 22 }, { cx: 400, cy: 178 }],
  },
  'Subsidized Merchant': {
    viewBox: '0 0 640 220',
    hullPath: 'M 28,110 L 92,24 L 558,24 L 608,65 L 608,155 L 558,196 L 92,196 Z',
    sections: [
      { x: 95,  y: 28, w: 78,  h: 164, style: STYLES.bridge, label: 'BRIDGE' },
      { x: 345, y: 28, w: 168, h: 164, style: STYLES.cargo,  label: 'CARGO'  },
      { x: 517, y: 28, w: 85,  h: 164, style: STYLES.engine, noLabel: true   },
    ],
    stateroomArea: { x: 177, y: 28, w: 164, h: 164, cols: 4, rows: 4 },
    turretSlots: [
      { cx: 220, cy: 24 }, { cx: 360, cy: 24 },
      { cx: 280, cy: 196 }, { cx: 460, cy: 196 },
    ],
  },
  'Yacht': {
    viewBox: '0 0 580 190',
    hullPath: 'M 42,95 L 110,22 L 460,22 L 522,58 L 525,95 L 522,132 L 460,168 L 110,168 Z',
    sections: [
      { x: 113, y: 26, w: 78,  h: 138, style: STYLES.bridge, label: 'BRIDGE' },
      { x: 348, y: 26, w: 50,  h: 65,  style: STYLES.lounge, label: 'LOUNGE' },
      { x: 348, y: 95, w: 50,  h: 69,  style: STYLES.cargo,  label: 'CARGO'  },
      { x: 402, y: 26, w: 115, h: 138, style: STYLES.engine, noLabel: true   },
    ],
    stateroomArea: { x: 195, y: 26, w: 149, h: 138, cols: 2, rows: 4 },
    turretSlots: [{ cx: 275, cy: 22 }, { cx: 390, cy: 168 }],
  },
  "Ship's Boat": {
    viewBox: '0 0 500 160',
    hullPath: 'M 26,80 L 82,22 L 382,22 L 432,50 L 435,80 L 432,110 L 382,138 L 82,138 Z',
    sections: [
      { x: 85,  y: 26, w: 75, h: 108, style: STYLES.bridge, label: 'COCKPIT' },
      { x: 300, y: 26, w: 78, h: 108, style: STYLES.cargo,  label: 'CARGO'   },
      { x: 382, y: 26, w: 50, h: 108, style: STYLES.engine, noLabel: true    },
    ],
    stateroomArea: { x: 164, y: 26, w: 132, h: 108, cols: 2, rows: 2 },
    turretSlots: [],
  },
};

// Pure export — used in tests to verify layout data without rendering.
export function getSchematicLayout(ship) {
  return LAYOUTS[ship?.type] ?? null;
}

function SectionRect({ x, y, w, h, style, label, sub, noLabel }) {
  const showText = !noLabel && w > 22 && h > 12;
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill={style.fill} stroke={style.stroke} strokeWidth="1" />
      {showText && label && (
        <text
          x={cx} y={sub && h > 28 ? cy - 1 : cy + 3.5}
          textAnchor="middle" fontFamily={FONT} fontSize="9" fill={LABEL} letterSpacing="0.8"
        >
          {label}
        </text>
      )}
      {showText && sub && h > 28 && (
        <text x={cx} y={cy + 10} textAnchor="middle" fontFamily={FONT} fontSize="7" fill={DIM}>
          {sub}
        </text>
      )}
    </>
  );
}

function StateroomGrid({ x, y, w, h, cols, rows, count }) {
  const cg = 3;
  const rg = 8;
  const rw = (w - (cols - 1) * cg) / cols;
  const rh = (h - (rows - 1) * rg) / rows;
  const cells = [];
  let n = 0;
  outer: for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (n >= count) break outer;
      cells.push({
        x: x + col * (rw + cg),
        y: y + row * (rh + rg),
        w: rw,
        h: rh,
        n: ++n,
      });
    }
  }
  return (
    <>
      {cells.map((c) => (
        <g key={c.n}>
          <rect
            x={c.x} y={c.y} width={c.w} height={c.h}
            fill={STYLES.cabin.fill} stroke={STYLES.cabin.stroke} strokeWidth="1"
          />
          {c.w >= 18 && c.h >= 12 && (
            <text
              x={c.x + c.w / 2} y={c.y + c.h / 2 + 3.5}
              textAnchor="middle" fontFamily={FONT} fontSize="7.5" fill={DIM}
            >
              {String(c.n).padStart(2, '0')}
            </text>
          )}
        </g>
      ))}
    </>
  );
}

function TurretMarker({ cx, cy }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={8} fill="rgba(240,191,91,0.1)" stroke="rgba(240,191,91,0.7)" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r={3.5} fill="rgba(240,191,91,0.65)" />
    </g>
  );
}

export function ShipSchematic({ ship }) {
  const id = useId();
  const layout = LAYOUTS[ship?.type];
  if (!layout) return null;

  const sections = layout.sections.map((s) => {
    if (s.label === 'CARGO') return { ...s, sub: `${ship.cargo}T` };
    if (s.label === 'DRIVES') {
      return { ...s, sub: ship.jumpRating ? `J${ship.jumpRating} / M${ship.maneuverRating}` : `M${ship.maneuverRating}` };
    }
    if (s.label === 'FUEL') return { ...s, sub: `${ship.fuelCapacity}T` };
    return s;
  });

  const turrets = layout.turretSlots.slice(0, ship.hardpoints);

  return (
    <svg
      viewBox={layout.viewBox} width="100%"
      style={{ display: 'block', maxHeight: '210px' }}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={id}>
          <path d={layout.hullPath} />
        </clipPath>
      </defs>
      <path d={layout.hullPath} fill={HULL_FILL} />
      <g clipPath={`url(#${id})`}>
        {sections.map((s, i) => <SectionRect key={i} {...s} />)}
        {layout.stateroomArea && (
          <StateroomGrid {...layout.stateroomArea} count={ship.staterooms} />
        )}
      </g>
      <path d={layout.hullPath} fill="none" stroke={HULL_STROKE} strokeWidth="1.5" />
      {turrets.map((t, i) => <TurretMarker key={i} {...t} />)}
    </svg>
  );
}
