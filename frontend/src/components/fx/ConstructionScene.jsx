import { motion, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { useEffect, useId } from 'react'

// Hand-built SVG construction site at dusk (dark theme) or sunrise (light
// theme). Colours come from CSS variables in index.css (--sky-*, --steel,
// --win-lit ...), so the same drawing follows the theme. All motion is CSS
// (.fx-* classes), so it costs almost nothing and respects reduced motion.

/* Deterministic pseudo-random numbers so the skyline is the same every render. */
function rng(seed) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export function makeStars({ seed, count, x0, x1, y0, y1 }) {
  const r = rng(seed)
  return Array.from({ length: count }, () => ({
    x: x0 + r() * (x1 - x0),
    y: y0 + r() * (y1 - y0),
    size: 0.6 + r() * 1.4,
    twinkle: r() < 0.45,
    d: r() * 5,
    t: 2.5 + r() * 4,
  }))
}

export function makeSkyline({ seed, x0, x1, baseY, minH, maxH, minW = 34, maxW = 96, windowChance = 0.32, antennas = true }) {
  const r = rng(seed)
  const buildings = []
  const windows = []
  let x = x0
  while (x < x1) {
    const w = minW + r() * (maxW - minW)
    const h = minH + r() * (maxH - minH)
    const top = baseY - h
    const b = { x, w, h, top, antenna: antennas && h > maxH * 0.82 && r() < 0.6 }
    buildings.push(b)
    // Window grid, inset from the edges.
    for (let wy = top + 10; wy < baseY - 12; wy += 15) {
      for (let wx = x + 7; wx < x + w - 9; wx += 12) {
        const roll = r()
        if (roll < windowChance) {
          windows.push({ x: wx, y: wy, lit: roll < windowChance * 0.55, twinkle: r() < 0.08, d: r() * 8, t: 3 + r() * 6 })
        }
      }
    }
    x += w + 2 + r() * 10
  }
  return { buildings, windows }
}

export function Stars({ stars }) {
  return (
    <g style={{ opacity: 'var(--star-opacity)' }}>
      {stars.map((s, i) => (
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={s.size}
          fill="#fff6dd"
          className={s.twinkle ? 'fx-twinkle' : undefined}
          style={s.twinkle ? { '--d': `${s.d}s`, '--t': `${s.t}s` } : { opacity: 0.55 }}
        />
      ))}
    </g>
  )
}

export function Skyline({ data, fill, baseY }) {
  return (
    <g>
      {data.buildings.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={b.top} width={b.w} height={b.h + 4} fill={fill} />
          {b.antenna && (
            <>
              <line x1={b.x + b.w / 2} y1={b.top} x2={b.x + b.w / 2} y2={b.top - 26} stroke={fill} strokeWidth="2" />
              <circle cx={b.x + b.w / 2} cy={b.top - 27} r="2.2" fill="#ef4444" className="fx-blink" style={{ '--d': `${(i % 5) * 0.3}s` }} />
            </>
          )}
        </g>
      ))}
      {data.windows.map((w, i) => (
        <rect
          key={i}
          x={w.x}
          y={w.y}
          width="5"
          height="7"
          rx="0.8"
          fill={w.lit ? 'var(--win-lit)' : 'var(--win-dim)'}
          className={w.twinkle ? 'fx-twinkle' : undefined}
          style={w.twinkle ? { '--d': `${w.d}s`, '--t': `${w.t}s` } : { opacity: w.lit ? 0.85 : 1 }}
        />
      ))}
      <rect x={-4000} y={baseY} width={9000} height={400} fill={fill} />
    </g>
  )
}

export function Cloud({ x, y, s = 1, d = 0, t = 70, dx = 140 }) {
  return (
    <g className="fx-drift" style={{ '--d': `${d}s`, '--t': `${t}s`, '--dx': `${dx}px` }}>
      <g transform={`translate(${x} ${y}) scale(${s})`} fill="var(--cloud)">
        <ellipse cx="0" cy="0" rx="90" ry="20" />
        <ellipse cx="-38" cy="-12" rx="44" ry="22" />
        <ellipse cx="22" cy="-20" rx="52" ry="28" />
        <ellipse cx="70" cy="-6" rx="36" ry="16" />
      </g>
    </g>
  )
}

function SunGlow({ id, cx, cy, r }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} className="fx-pulse-glow" />
      <circle cx={cx} cy={cy + r * 0.08} r={r * 0.16} fill="var(--sun)" opacity="0.9" />
    </g>
  )
}

/** Dust and sparks drifting up from the site. */
function Dust({ x, y, w, count = 14, seed = 7 }) {
  const r = rng(seed)
  return (
    <g>
      {Array.from({ length: count }, (_, i) => (
        <circle
          key={i}
          cx={x + r() * w}
          cy={y - r() * 20}
          r={0.8 + r() * 1.6}
          fill={r() < 0.3 ? '#ff9f43' : 'var(--steel)'}
          className="fx-rise"
          style={{ '--d': `${r() * 9}s`, '--t': `${7 + r() * 6}s`, '--dx': `${-30 + r() * 60}px`, '--o': 0.3 + r() * 0.5 }}
        />
      ))}
    </g>
  )
}

/**
 * A two-storey house drawn in order: slab, columns, beams, roof, walls, then
 * the lights come on. Local coordinates: 320 wide, ground at y = 260.
 */
export function HouseBuild({ x, y, scale = 1, delay = 0.3 }) {
  const d = (s) => ({ '--d': `${delay + s}s` })
  const steel = { stroke: 'var(--steel)', strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' }
  const soft = { stroke: 'var(--steel-soft)', strokeLinecap: 'round', fill: 'none' }
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* walls fill in after the frame */}
      <g className="fx-appear" style={{ ...d(2.3), '--o': 1 }}>
        <rect x="10" y="112" width="300" height="140" fill="var(--house-wall)" />
        <path d="M-4 116 160 20 324 116Z" fill="var(--house-wall)" />
        <rect x="10" y="112" width="300" height="140" fill="var(--wall)" />
        <path d="M-4 116 160 20 324 116Z" fill="var(--wall)" />
      </g>
      {/* scaffolding */}
      <g {...soft} strokeWidth="1.6" strokeDasharray="5 5">
        <line x1="-26" y1="252" x2="-26" y2="96" pathLength="1" className="fx-draw" style={d(0.9)} />
        <line x1="-8" y1="252" x2="-8" y2="96" pathLength="1" className="fx-draw" style={d(1)} />
        {[214, 176, 138, 100].map((yy, i) => (
          <line key={yy} x1="-30" y1={yy} x2="-4" y2={yy} pathLength="1" className="fx-draw" style={d(1.1 + i * 0.08)} />
        ))}
      </g>
      {/* slab */}
      <rect x="-14" y="252" width="348" height="9" rx="1.5" fill="var(--steel-soft)" className="fx-appear" style={d(0)} />
      {/* columns */}
      <g {...steel} strokeWidth="5">
        {[12, 110, 210, 308].map((cx, i) => (
          <line key={cx} x1={cx} y1="252" x2={cx} y2="112" pathLength="1" className="fx-draw" style={d(0.25 + i * 0.12)} />
        ))}
      </g>
      {/* beams */}
      <g {...steel} strokeWidth="4.5">
        <line x1="8" y1="182" x2="312" y2="182" pathLength="1" className="fx-draw" style={d(0.85)} />
        <line x1="4" y1="112" x2="316" y2="112" pathLength="1" className="fx-draw" style={d(1.05)} />
      </g>
      {/* cross bracing */}
      <g {...soft} strokeWidth="1.5">
        <line x1="12" y1="252" x2="110" y2="182" pathLength="1" className="fx-draw" style={d(1.25)} />
        <line x1="210" y1="182" x2="308" y2="252" pathLength="1" className="fx-draw" style={d(1.35)} />
        <line x1="12" y1="182" x2="110" y2="112" pathLength="1" className="fx-draw" style={d(1.45)} />
        <line x1="210" y1="112" x2="308" y2="182" pathLength="1" className="fx-draw" style={d(1.55)} />
      </g>
      {/* roof */}
      <path d="M-6 116 160 16 326 116" {...steel} strokeWidth="5" pathLength="1" className="fx-draw" style={d(1.6)} />
      <g {...soft} strokeWidth="1.6">
        <line x1="160" y1="18" x2="160" y2="112" pathLength="1" className="fx-draw" style={d(2)} />
        <line x1="80" y1="66" x2="80" y2="112" pathLength="1" className="fx-draw" style={d(2.1)} />
        <line x1="240" y1="66" x2="240" y2="112" pathLength="1" className="fx-draw" style={d(2.15)} />
      </g>
      {/* lights on */}
      <g fill="var(--win-lit)">
        {[
          [30, 128],
          [130, 128],
          [230, 128],
          [30, 200],
          [230, 200],
        ].map(([wx, wy], i) => (
          <rect key={`${wx}-${wy}`} x={wx} y={wy} width="60" height="34" rx="2" className="fx-appear" style={{ ...d(2.9 + i * 0.18), '--o': 0.92 }} />
        ))}
        <rect x="140" y="194" width="40" height="58" rx="2" className="fx-appear" style={{ ...d(3.8), '--o': 0.7 }} />
      </g>
      <g stroke="var(--steel)" strokeWidth="1.5" opacity="0.6" className="fx-appear" style={{ ...d(3), '--o': 0.6 }}>
        {[30, 130, 230].map((wx) => (
          <line key={wx} x1={wx + 30} y1="128" x2={wx + 30} y2="162" />
        ))}
        {[30, 230].map((wx) => (
          <line key={wx} x1={wx + 30} y1="200" x2={wx + 30} y2="234" />
        ))}
      </g>
      <ellipse cx="160" cy="262" rx="190" ry="16" fill="var(--win-lit)" className="fx-appear" style={{ ...d(3.9), '--o': 0.12 }} />
    </g>
  )
}

/**
 * Tower crane. Local coordinates: mast base at (0,0), up is negative y.
 * `hookRest`: cable length when lowered; `lift`: how far the load rises.
 */
export function Crane({ x, y, scale = 1, travel = -220, hookRest = 125, lift = 90, jib = 330 }) {
  const steel = { stroke: 'var(--steel)', fill: 'none', strokeLinejoin: 'round' }
  const lattice = (x0, x1, yTop, yBot, step) => {
    const dir = Math.sign(x1 - x0)
    let d = `M${x0} ${yBot}`
    let up = true
    for (let xx = x0 + step * dir; dir * xx <= dir * x1; xx += step * dir) {
      d += ` L${xx} ${up ? yTop : yBot}`
      up = !up
    }
    return d
  }
  let mastPath = 'M-9 0'
  for (let yy = 0, left = true; yy > -380; yy -= 20, left = !left) mastPath += ` L${left ? 9 : -9} ${yy - 20}`
  const trolleyX = -90
  const cableTop = -385
  const hookY = cableTop + hookRest

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* base and ballast */}
      <rect x="-36" y="-8" width="72" height="8" rx="1" fill="var(--steel-soft)" />
      <rect x="-28" y="-18" width="22" height="10" fill="var(--steel-soft)" />
      <rect x="6" y="-18" width="22" height="10" fill="var(--steel-soft)" />
      {/* mast */}
      <g {...steel} strokeWidth="2.6">
        <line x1="-9" y1="0" x2="-9" y2="-392" />
        <line x1="9" y1="0" x2="9" y2="-392" />
      </g>
      <path d={mastPath} {...steel} strokeWidth="1.2" opacity="0.8" />
      {/* slewing unit, cab, apex */}
      <rect x="-14" y="-398" width="28" height="10" fill="var(--steel)" />
      <rect x="12" y="-414" width="26" height="20" rx="2" fill="var(--steel-soft)" />
      <rect x="27" y="-410" width="8" height="9" rx="1" fill="var(--win-lit)" opacity="0.9" />
      <path d="M-9 -398 0 -456 9 -398" {...steel} strokeWidth="2.4" />
      {/* jib and counter-jib */}
      <g {...steel} strokeWidth="2.4">
        <line x1={-jib} y1="-398" x2="0" y2="-398" />
        <line x1={-jib} y1="-410" x2="0" y2="-410" />
        <line x1="0" y1="-398" x2="112" y2="-398" />
        <line x1="0" y1="-406" x2="112" y2="-406" />
      </g>
      <path d={lattice(0, -jib, -410, -398, 14)} {...steel} strokeWidth="1.1" opacity="0.8" />
      <path d={lattice(0, 112, -406, -398, 14)} {...steel} strokeWidth="1.1" opacity="0.8" />
      <rect x="84" y="-406" width="30" height="28" rx="1.5" fill="var(--steel-soft)" />
      <g stroke="var(--steel-soft)" strokeWidth="1.3">
        <line x1="0" y1="-456" x2={-jib} y2="-410" />
        <line x1="0" y1="-456" x2="112" y2="-406" />
      </g>
      {/* aviation warning lights */}
      <circle cx="0" cy="-459" r="3.6" fill="#ef4444" className="fx-blink" />
      <circle cx={-jib} cy="-413" r="3" fill="#ef4444" className="fx-blink" style={{ '--d': '0.8s' }} />

      {/* trolley, cable and load move together */}
      <g className="fx-trolley" style={{ '--travel': `${travel}px` }}>
        <rect x={trolleyX - 11} y="-398" width="22" height="8" rx="1.5" fill="var(--steel)" />
        <rect
          x={trolleyX - 0.8}
          y={cableTop}
          width="1.6"
          height={hookRest}
          fill="var(--steel)"
          className="fx-cable"
          style={{ '--cable-min': (hookRest - lift) / hookRest }}
        />
        <g className="fx-hoist" style={{ '--lift': `${-lift}px` }}>
          <rect x={trolleyX - 7} y={hookY} width="14" height="11" rx="2" fill="var(--steel)" />
          <path d={`M${trolleyX} ${hookY + 11} v6 a4 4 0 1 1 -4 4`} stroke="var(--steel)" strokeWidth="2" fill="none" />
          <g className="fx-sway">
            <line x1={trolleyX} y1={hookY + 20} x2={trolleyX - 44} y2={hookY + 44} stroke="var(--steel-soft)" strokeWidth="1.4" />
            <line x1={trolleyX} y1={hookY + 20} x2={trolleyX + 44} y2={hookY + 44} stroke="var(--steel-soft)" strokeWidth="1.4" />
            {/* steel I-beam */}
            <rect x={trolleyX - 58} y={hookY + 44} width="116" height="4" fill="var(--steel)" />
            <rect x={trolleyX - 58} y={hookY + 52} width="116" height="4" fill="var(--steel)" />
            <rect x={trolleyX - 58} y={hookY + 47} width="116" height="6" fill="var(--steel-soft)" />
          </g>
        </g>
      </g>
    </g>
  )
}

/** Unique, URL-safe id for this drawing's gradient. */
function useSunId() {
  return `sun-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
}

function Defs({ id }) {
  return (
    <defs>
      <radialGradient id={id}>
        <stop offset="0%" stopColor="var(--sun)" stopOpacity="0.55" />
        <stop offset="35%" stopColor="var(--sun)" stopOpacity="0.18" />
        <stop offset="100%" stopColor="var(--sun)" stopOpacity="0" />
      </radialGradient>
    </defs>
  )
}

/* Layouts are generated once at module load. */
const DESKTOP = {
  stars: makeStars({ seed: 11, count: 110, x0: -700, x1: 2140, y0: -500, y1: 560 }),
  far: makeSkyline({ seed: 21, x0: -900, x1: 2340, baseY: 792, minH: 70, maxH: 250 }),
  near: makeSkyline({ seed: 37, x0: -900, x1: 760, baseY: 800, minH: 30, maxH: 120, minW: 46, maxW: 120, windowChance: 0.22, antennas: false }),
  nearRight: makeSkyline({ seed: 41, x0: 1420, x1: 2340, baseY: 800, minH: 30, maxH: 110, minW: 46, maxW: 120, windowChance: 0.22, antennas: false }),
}
const MOBILE = {
  stars: makeStars({ seed: 5, count: 40, x0: -200, x1: 600, y0: -120, y1: 200 }),
  far: makeSkyline({ seed: 23, x0: -400, x1: 820, baseY: 334, minH: 30, maxH: 120, minW: 22, maxW: 54, windowChance: 0.26 }),
}

/** Parallax offsets for a layer, driven by the pointer position (-1..1). */
function useLayer(px, py, depth) {
  const x = useTransform(px, (v) => v * depth)
  const y = useTransform(py, (v) => v * depth * 0.5)
  return { x, y }
}

/**
 * Full hero scene. `pointer` = { x, y } motion values in -1..1 (from the hero).
 * Desktop: house and crane on the right, text sits on the left.
 */
export function HeroSceneDesktop({ px, py, buildDelay = 0.6 }) {
  const sun = useSunId()
  const stars = useLayer(px, py, -4)
  const far = useLayer(px, py, -10)
  const site = useLayer(px, py, -22)
  const near = useLayer(px, py, -30)
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMax meet"
      className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible lg:block"
    >
      <Defs id={sun} />
      <motion.g style={stars}>
        <Stars stars={DESKTOP.stars} />
        <Cloud x={260} y={210} s={1.2} t={80} d={-20} />
        <Cloud x={900} y={130} s={0.9} t={95} d={-50} dx={180} />
        <Cloud x={1300} y={300} s={0.7} t={70} d={-10} />
      </motion.g>
      <SunGlow id={sun} cx={1040} cy={792} r={420} />
      <motion.g style={far}>
        <Skyline data={DESKTOP.far} fill="var(--skyline-far)" baseY={792} />
      </motion.g>
      <motion.g style={site}>
        <HouseBuild x={820} y={800 - 260 * 1.15} scale={1.15} delay={buildDelay} />
        <Crane x={1290} y={800} scale={1.3} travel={-220} hookRest={128} lift={92} />
        <Dust x={800} y={790} w={420} />
      </motion.g>
      <motion.g style={near}>
        <Skyline data={DESKTOP.near} fill="var(--skyline-near)" baseY={800} />
        <Skyline data={DESKTOP.nearRight} fill="var(--skyline-near)" baseY={800} />
        <rect x={-4000} y={812} width={9000} height={600} fill="var(--ground)" />
      </motion.g>
    </svg>
  )
}

/** Phone/tablet scene: sits under the centred text as a normal block. */
export function HeroSceneMobile({ buildDelay = 0.9 }) {
  const sun = useSunId()
  return (
    <svg aria-hidden="true" viewBox="0 0 400 360" className="pointer-events-none relative block w-full overflow-visible lg:hidden">
      <Defs id={sun} />
      <Stars stars={MOBILE.stars} />
      <Cloud x={90} y={60} s={0.45} t={70} dx={40} />
      <SunGlow id={sun} cx={170} cy={334} r={190} />
      <Skyline data={MOBILE.far} fill="var(--skyline-far)" baseY={334} />
      <HouseBuild x={22} y={340 - 260 * 0.62} scale={0.62} delay={buildDelay} />
      <Crane x={320} y={340} scale={0.62} travel={-200} hookRest={120} lift={80} />
      <Dust x={20} y={334} w={220} count={8} />
      <rect x={-2000} y={340} width={4400} height={400} fill="var(--ground)" />
    </svg>
  )
}

/** Quiet skyline + crane for behind sign-in cards and the closing call-to-action. */
export function BackdropScene({ className = '', craneX = 1250, craneScale = 1.2, fixed = false }) {
  const sun = useSunId()
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMax slice"
      className={`pointer-events-none ${fixed ? 'fixed' : 'absolute'} inset-0 h-full w-full ${className}`}
    >
      <Defs id={sun} />
      <Stars stars={DESKTOP.stars} />
      <Cloud x={300} y={240} s={1.1} t={90} d={-30} />
      <SunGlow id={sun} cx={720} cy={860} r={520} />
      {/* the hero's skyline sits on y=792; lower it onto this ground line */}
      <g opacity="0.85" transform="translate(0 70)">
        <Skyline data={DESKTOP.far} fill="var(--skyline-far)" baseY={792} />
      </g>
      <Crane x={craneX} y={868} scale={craneScale} travel={-200} hookRest={140} lift={100} />
      <rect x={-4000} y={866} width={9000} height={400} fill="var(--skyline-near)" />
    </svg>
  )
}

/** Pointer position over `ref` as smoothed motion values in -1..1. */
export function usePointerParallax(ref) {
  const reduce = useReducedMotion()
  const px = useSpring(0, { stiffness: 60, damping: 18 })
  const py = useSpring(0, { stiffness: 60, damping: 18 })
  useEffect(() => {
    const el = ref.current
    if (!el || reduce) return undefined
    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return
      const r = el.getBoundingClientRect()
      px.set(((e.clientX - r.left) / r.width) * 2 - 1)
      py.set(((e.clientY - r.top) / r.height) * 2 - 1)
    }
    const onLeave = () => {
      px.set(0)
      py.set(0)
    }
    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [ref, reduce, px, py])
  return { px, py }
}
