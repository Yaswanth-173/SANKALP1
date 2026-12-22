import { useId } from 'react'
import { motion } from 'framer-motion'
import { Cloud, Crane, Skyline, Stars, makeSkyline, makeStars } from '../fx/ConstructionScene.jsx'

/**
 * The homeowner's house, drawn as far as the project has really got.
 * The six stages and their thresholds match the server's build stages
 * (MILESTONES in projects.controller.js): a stage is done at its
 * threshold, the one after it is under way, the rest are still to come.
 *
 * Done stages settle into place one after another, the stage under way is
 * filled up to a glowing work front over its gold dashed outline, and the
 * stages still to come show as a faint dashed blueprint. Colours come from
 * the scene variables in index.css, so it follows the light/dark theme.
 */
export const STAGES = [
  { key: 'foundation', label: 'Foundation Work', threshold: 15 },
  { key: 'plinth', label: 'Plinth & Columns', threshold: 30 },
  { key: 'walls', label: 'Wall Construction', threshold: 55 },
  { key: 'electrical', label: 'Electrical Work', threshold: 75 },
  { key: 'plumbing', label: 'Plumbing Work', threshold: 90 },
  { key: 'finishing', label: 'Finishing', threshold: 100 },
]

/** Each stage with its status and how far into it the build is (0–1). */
export function stageStates(progress, milestones) {
  const known = progress != null || milestones?.length
  const p = Number(progress) || 0
  let prev = 0
  return STAGES.map((s) => {
    const m = milestones?.find((x) => x.key === s.key)
    const status = !known ? 'pending' : m?.status || (p >= s.threshold ? 'completed' : p >= prev ? 'in_progress' : 'pending')
    const fraction =
      status === 'completed' ? 1 : status === 'in_progress' ? Math.min(0.96, Math.max(0.12, (p - prev) / (s.threshold - prev))) : 0
    const out = { ...s, label: m?.label || s.label, startDate: m?.startDate ?? null, endDate: m?.endDate ?? null, status, fraction }
    prev = s.threshold
    return out
  })
}

const GROUND = 286
const COLS = [160, 232, 308, 380]
// Wall panels between the columns, ground floor and first floor.
const PANELS = [
  [164.5, 227.5],
  [236.5, 303.5],
  [312.5, 375.5],
]
const WINDOWS = [
  { x: 176, y: 221, w: 40, h: 30 },
  { x: 324, y: 221, w: 40, h: 30 },
  { x: 176, y: 147, w: 40, h: 32 },
  { x: 250, y: 147, w: 40, h: 32 },
  { x: 324, y: 147, w: 40, h: 32 },
]
const DOOR = { x: 254, y: 216, w: 32, h: 50 }

function Foundation() {
  return (
    <>
      {COLS.map((c) => (
        <path key={c} className="hp-soft" d={`M${c - 17} 302 L${c + 17} 302 L${c + 8} 289 L${c - 8} 289Z`} />
      ))}
      <rect className="hp-solid" x="134" y="274" width="272" height="12" rx="2" />
    </>
  )
}

function Plinth() {
  return (
    <>
      <rect className="hp-solid" x="146" y="266" width="248" height="8" rx="1" />
      {COLS.map((c, i) => (
        <rect key={c} className="hp-solid hp-rise" style={{ '--i': i }} x={c - 4.5} y="124" width="9" height="142" rx="1" />
      ))}
    </>
  )
}

function Walls({ id, painted }) {
  const wall = painted ? { className: 'hp-paint', fill: `url(#${id}-paint)` } : { className: 'hp-wall' }
  return (
    <>
      {PANELS.map(([x0, x1]) => (
        <g key={x0}>
          <rect {...wall} x={x0} y="206" width={x1 - x0} height="60" />
          <rect {...wall} x={x0} y="133" width={x1 - x0} height="65" />
          {!painted && (
            <>
              <rect className="hp-hide-todo" fill={`url(#${id}-brick)`} x={x0} y="206" width={x1 - x0} height="60" />
              <rect className="hp-hide-todo" fill={`url(#${id}-brick)`} x={x0} y="133" width={x1 - x0} height="65" />
            </>
          )}
        </g>
      ))}
      {/* first-floor slab, roof slab and parapet */}
      <rect className="hp-solid" x="142" y="198" width="256" height="8" rx="1" />
      <rect className="hp-solid" x="136" y="124" width="268" height="9" rx="1" />
      <rect className="hp-soft" x="136" y="113" width="268" height="4" rx="1" />
      {[140, 186, 232, 278, 324, 370, 397].map((x) => (
        <rect key={x} className="hp-soft hp-hide-todo" x={x} y="115" width="3" height="9" />
      ))}
      {[...WINDOWS, DOOR].map((w) => (
        <rect key={`${w.x}-${w.y}`} className="hp-open" x={w.x} y={w.y} width={w.w} height={w.h} rx="1.5" />
      ))}
    </>
  )
}

function Electrical() {
  return (
    <>
      <line className="hp-line" x1="96" y1={GROUND} x2="96" y2="150" strokeWidth="3" />
      <line className="hp-line" x1="84" y1="157" x2="108" y2="157" strokeWidth="2.5" />
      <path className="hp-line" d="M106 157 Q132 178 158 170" strokeWidth="1.2" />
      <path className="hp-line" d="M86 157 Q60 174 28 166" strokeWidth="1.2" />
      {[...WINDOWS, { ...DOOR, h: 24 }].map((w, i) => (
        <g key={`${w.x}-${w.y}`} className="hp-hide-todo">
          <rect className="hp-halo" x={w.x - 4} y={w.y - 4} width={w.w + 8} height={w.h + 8} rx="4" />
          <rect className="hp-lit" style={{ '--i': i }} x={w.x + 2.5} y={w.y + 2.5} width={w.w - 5} height={w.h - 5} rx="1" />
        </g>
      ))}
    </>
  )
}

function Plumbing() {
  return (
    <>
      <rect className="hp-soft" x="335" y="104" width="4" height="10" />
      <rect className="hp-soft" x="361" y="104" width="4" height="10" />
      <rect className="hp-solid" x="330" y="80" width="40" height="25" rx="6" />
      <path className="hp-line hp-hide-todo" d="M333 88h34M333 97h34" strokeWidth="0.8" opacity="0.45" />
      <path className="hp-line" d="M370 94 H394 V262 H386" strokeWidth="3.2" />
      <path className="hp-water hp-flow hp-hide-todo" d="M370 94 H394 V262 H386" strokeWidth="1.6" />
      <rect className="hp-solid" x="382" y="259" width="5" height="8" rx="1" />
    </>
  )
}

function Tree({ x, s = 1, d = 0 }) {
  return (
    <g transform={`translate(${x} ${GROUND}) scale(${s})`}>
      <rect className="hp-door" x="-2.5" y="-52" width="5" height="52" rx="1.5" />
      <g className="hp-sway" style={{ animationDelay: `${d}s` }}>
        <circle className="hp-leaf" cx="0" cy="-66" r="20" />
        <circle className="hp-leaf" cx="-13" cy="-53" r="13" />
        <circle className="hp-leaf" cx="13" cy="-55" r="14" />
      </g>
    </g>
  )
}

function Finishing() {
  return (
    <>
      {WINDOWS.map((w) => (
        <g key={`${w.x}-${w.y}`} className="hp-hide-todo">
          <rect x={w.x} y={w.y} width={w.w} height={w.h} rx="1.5" fill="none" stroke="var(--win-lit)" strokeOpacity="0.75" strokeWidth="2" />
          <line x1={w.x + w.w / 2} y1={w.y} x2={w.x + w.w / 2} y2={w.y + w.h} stroke="var(--win-lit)" strokeOpacity="0.6" strokeWidth="1.4" />
          <rect className="hp-solid" x={w.x - 3} y={w.y + w.h} width={w.w + 6} height="3" rx="1" />
        </g>
      ))}
      <rect className="hp-door" x={DOOR.x} y={DOOR.y} width={DOOR.w} height={DOOR.h} rx="1.5" />
      <circle className="hp-lit hp-hide-todo" cx={DOOR.x + DOOR.w - 6} cy={DOOR.y + 28} r="1.8" />
      <rect className="hp-soft" x="244" y="274" width="52" height="6" rx="1" />
      <rect className="hp-soft" x="238" y="280" width="64" height="6" rx="1" />
      <ellipse className="hp-leaf" cx="186" cy="281" rx="18" ry="8" />
      <ellipse className="hp-leaf" cx="342" cy="281" rx="20" ry="8" />
      <Tree x={56} s={1.05} />
      <Tree x={470} s={0.9} d={-1.6} />
      {/* garden lamp */}
      <line className="hp-line" x1="432" y1={GROUND} x2="432" y2="246" strokeWidth="2.2" />
      <rect className="hp-solid" x="426" y="238" width="12" height="8" rx="2" />
      <circle className="hp-halo hp-hide-todo" cx="432" cy="250" r="16" />
    </>
  )
}

const SHAPES = { foundation: Foundation, plinth: Plinth, walls: Walls, electrical: Electrical, plumbing: Plumbing, finishing: Finishing }

// Area each stage's work front sweeps through, and which way it moves.
const FRONT = {
  foundation: { x: 126, y: 268, w: 288, h: 38, dir: 'right' },
  plinth: { x: 138, y: 120, w: 264, h: 156, dir: 'up' },
  walls: { x: 130, y: 108, w: 280, h: 162, dir: 'up' },
  electrical: { x: 24, y: 140, w: 390, h: 150, dir: 'right' },
  plumbing: { x: 322, y: 76, w: 82, h: 196, dir: 'down' },
  finishing: { x: 20, y: 100, w: 500, h: 206, dir: 'right' },
}

const EASE = [0.16, 1, 0.3, 1]

/** The built part of the stage under way, and the glowing line where work is happening. */
function UnderWay({ stage, id, painted, delay }) {
  const Shape = SHAPES[stage.key]
  const b = FRONT[stage.key]
  const f = stage.fraction
  const t = { duration: 1.6, delay, ease: EASE }
  let clip
  let line
  let shift
  if (b.dir === 'right') {
    clip = { initial: { width: 0 }, animate: { width: b.w * f }, x: b.x, y: b.y, height: b.h }
    line = { x1: b.x + b.w * f, x2: b.x + b.w * f, y1: b.y + 8, y2: b.y + b.h - 4 }
    shift = { initial: { x: -b.w * f }, animate: { x: 0 } }
  } else if (b.dir === 'up') {
    clip = { initial: { y: b.y + b.h, height: 0 }, animate: { y: b.y + b.h * (1 - f), height: b.h * f }, x: b.x, width: b.w }
    line = { x1: b.x + 6, x2: b.x + b.w - 6, y1: b.y + b.h * (1 - f), y2: b.y + b.h * (1 - f) }
    shift = { initial: { y: b.h * f }, animate: { y: 0 } }
  } else {
    clip = { initial: { height: 0 }, animate: { height: b.h * f }, x: b.x, y: b.y, width: b.w }
    line = { x1: b.x + 4, x2: b.x + b.w - 4, y1: b.y + b.h * f, y2: b.y + b.h * f }
    shift = { initial: { y: -b.h * f }, animate: { y: 0 } }
  }
  const { initial, animate, ...rect } = clip
  const midX = (line.x1 + line.x2) / 2
  const midY = (line.y1 + line.y2) / 2
  return (
    <>
      <defs>
        <clipPath id={`${id}-wip`}>
          <motion.rect {...rect} initial={initial} animate={animate} transition={t} />
        </clipPath>
      </defs>
      <g className="hp-todo hp-wip">
        <Shape id={id} painted={painted} />
      </g>
      <g className="hp-built" clipPath={`url(#${id}-wip)`} style={{ '--d': `${delay}s` }}>
        <Shape id={id} painted={painted} />
      </g>
      <motion.g initial={shift.initial} animate={shift.animate} transition={t}>
        <line className="hp-front" {...line} />
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} className="hp-spark" cx={midX + (i - 1.5) * 14} cy={midY} r="1.8" style={{ '--i': i, '--sx': `${(i - 1.5) * 6}px` }} />
        ))}
      </motion.g>
    </>
  )
}

const SKY = makeStars({ seed: 41, count: 70, x0: -620, x1: 560, y0: 6, y1: 200 })
const CITY = makeSkyline({ seed: 23, x0: -640, x1: 600, baseY: GROUND, minH: 26, maxH: 104, minW: 24, maxW: 66, windowChance: 0.22 })

export default function HouseProgress({ stages, viewBox = '0 0 560 320', preserveAspectRatio = 'xMidYMax meet', className = '' }) {
  const id = `hp${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const painted = stages[5]?.status === 'completed'
  const finished = stages.every((s) => s.status === 'completed')
  const wip = stages.findIndex((s) => s.status === 'in_progress')
  const lit = stages[3]?.status === 'completed'
  let order = 0
  const delays = stages.map((s) => (s.status === 'completed' ? 0.35 + order++ * 0.42 : 0))
  const wipDelay = 0.35 + order * 0.42

  return (
    <svg viewBox={viewBox} preserveAspectRatio={preserveAspectRatio} className={`hp-scene ${className}`} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-moon`}>
          <stop offset="0%" stopColor="var(--hp-moon)" stopOpacity="0.5" />
          <stop offset="100%" stopColor="var(--hp-moon)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-paint`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--paint-1)" />
          <stop offset="100%" stopColor="var(--paint-2)" />
        </linearGradient>
        <pattern id={`${id}-brick`} width="16" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 0.3h16M0 4.3h16M4 0.3v4M12 4.3v4" stroke="var(--steel-soft)" strokeWidth="0.7" opacity="0.55" />
        </pattern>
      </defs>

      {/* sky */}
      <Stars stars={SKY} />
      <circle cx="252" cy="62" r="52" fill={`url(#${id}-moon)`} className="hp-glow" />
      <circle cx="252" cy="62" r="12" fill="var(--hp-moon)" opacity="0.95" />
      <Cloud x={180} y={78} s={0.5} t={80} d={-20} dx={120} />
      <Cloud x={-260} y={60} s={0.7} t={95} d={-50} dx={160} />
      <g opacity="0.6">
        <Skyline data={CITY} fill="var(--skyline-far)" baseY={GROUND} />
      </g>
      <rect x="-700" y={GROUND} width="1400" height="80" fill="var(--skyline-near)" />
      <line x1="-700" y1={GROUND} x2="700" y2={GROUND} stroke="var(--steel-soft)" strokeOpacity="0.35" />
      {lit && <ellipse cx="270" cy="290" rx="210" ry="14" className="hp-halo" />}

      {/* scaffolding while the frame is going up */}
      {wip >= 1 && wip <= 4 && (
        <g className="hp-scaffold hp-built" strokeWidth="1.6" style={{ '--d': `${wipDelay}s` }}>
          <line x1="122" y1={GROUND} x2="122" y2="112" />
          <line x1="140" y1={GROUND} x2="140" y2="112" />
          {[252, 218, 184, 150, 116].map((y) => (
            <line key={y} x1="116" y1={y} x2="146" y2={y} />
          ))}
        </g>
      )}

      {stages.map((s, i) => {
        const Shape = SHAPES[s.key]
        if (s.status === 'in_progress') return <UnderWay key={s.key} stage={s} id={id} painted={painted} delay={wipDelay} />
        return (
          <g key={s.key} className={s.status === 'completed' ? 'hp-done' : 'hp-todo'} style={{ '--d': `${delays[i]}s` }}>
            <Shape id={id} painted={painted} />
          </g>
        )
      })}

      {!finished && <Crane x={505} y={GROUND} scale={0.6} travel={-170} hookRest={66} lift={44} />}

      {finished &&
        [
          [128, 96, 0],
          [420, 108, 0.8],
          [270, 70, 1.6],
          [196, 92, 2.3],
          [356, 66, 3.1],
        ].map(([x, y, d]) => (
          <path
            key={x}
            d={`M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y} L${x + 2} ${y + 2} L${x} ${y + 7} L${x - 2} ${y + 2} L${x - 7} ${y} L${x - 2} ${y - 2}Z`}
            fill="var(--win-lit)"
            className="fx-twinkle"
            style={{ '--d': `${d}s`, '--t': '3.2s' }}
          />
        ))}
    </svg>
  )
}
