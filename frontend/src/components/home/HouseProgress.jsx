import { useId } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Cloud, Crane, Skyline, Stars, makeSkyline, makeStars } from '../fx/ConstructionScene.jsx'

/**
 * The homeowner's house, drawn as far as the project has really got.
 * The six stages and their thresholds match the server's build stages
 * (MILESTONES in projects.controller.js): a stage is done at its
 * threshold, the one after it is under way, the rest are still to come.
 *
 * When it appears, a scan line draws the plan on a blueprint grid, then
 * the done stages settle into place one after another. The stage under way
 * glows: it is filled up to a work front where blocks or bricks keep
 * landing and a worker hammers, while another worker wheels a barrow past.
 * Stages still to come stay a faint dashed blueprint. Birds, a passing car
 * and the crane keep the scene alive, and the layers shift with the
 * pointer (--px/--py set by usePointerDepth on a parent) for depth.
 * Colours come from the scene variables in index.css (light/dark theme).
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
// The part of the drawing each stage covers, softly lit while it is being built.
const AURA = {
  foundation: { x: 122, y: 262, w: 296, h: 46 },
  plinth: { x: 136, y: 116, w: 268, h: 162 },
  walls: { x: 130, y: 106, w: 280, h: 166 },
  electrical: { x: 20, y: 138, w: 396, h: 150 },
  plumbing: { x: 320, y: 72, w: 86, h: 200 },
  finishing: { x: 24, y: 96, w: 492, h: 210 },
}
const PLANKS = [252, 218, 184, 150, 116]

const EASE = [0.16, 1, 0.3, 1]
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

/** Where the work front ends up for a stage under way. */
function frontOf(stage) {
  const b = FRONT[stage.key]
  const f = stage.fraction
  if (b.dir === 'right') return { x: b.x + b.w * f, y: b.y + b.h / 2 }
  if (b.dir === 'up') return { x: b.x + b.w / 2, y: b.y + b.h * (1 - f) }
  return { x: b.x + b.w / 2, y: b.y + b.h * f }
}

/** Pieces that keep landing at the work front: blocks, column segments, bricks, drops, sparkles. */
function Drops({ stage }) {
  const fr = frontOf(stage)
  let items = []
  if (stage.key === 'foundation') {
    const base = clamp(fr.x - 18, 136, 370)
    items = [0, 1, 2].map((i) => ({ kind: 'block', x: base + i * 12, y: 274, w: 11, h: 12 }))
  } else if (stage.key === 'plinth') {
    const y = clamp(fr.y, 130, 266)
    items = COLS.map((c) => ({ kind: 'block', x: c - 4.5, y: y - 12, w: 9, h: 12 }))
  } else if (stage.key === 'walls') {
    const y = clamp(fr.y, 140, 264)
    items = PANELS.flatMap(([x0, x1]) => [
      { kind: 'brick', x: x0 + 4, y: y - 7, w: (x1 - x0) / 2 - 6, h: 6 },
      { kind: 'brick', x: x0 + (x1 - x0) / 2 + 2, y: y - 7, w: (x1 - x0) / 2 - 6, h: 6 },
    ])
  } else if (stage.key === 'plumbing') {
    items = [0, 1, 2].map((i) => ({ kind: 'drop', x: 394, y: clamp(fr.y, 100, 250) + i * 9 }))
  } else {
    // electrical and finishing: sparkles where the work is
    const x = clamp(fr.x, 60, 470)
    items = [-1, 0, 1].map((i) => ({ kind: 'star', x: x + i * 16, y: 170 + Math.abs(i) * 18 }))
  }
  return (
    <g className="hp-drops">
      {items.map((it, i) => {
        const style = { '--i': i }
        if (it.kind === 'drop') return <circle key={i} className="hp-drip" style={style} cx={it.x} cy={it.y} r="2.2" />
        if (it.kind === 'star')
          return (
            <path
              key={i}
              className="hp-twinkle"
              style={style}
              d={`M${it.x} ${it.y - 6} L${it.x + 1.6} ${it.y - 1.6} L${it.x + 6} ${it.y} L${it.x + 1.6} ${it.y + 1.6} L${it.x} ${it.y + 6} L${it.x - 1.6} ${it.y + 1.6} L${it.x - 6} ${it.y} L${it.x - 1.6} ${it.y - 1.6}Z`}
            />
          )
        return (
          <g key={i} className="hp-drop" style={style}>
            <rect className="hp-piece" x={it.x} y={it.y} width={it.w} height={it.h} rx="1" />
            <ellipse className="hp-dust" cx={it.x + it.w / 2} cy={it.y + it.h} rx={it.w * 0.9} ry="2.2" />
          </g>
        )
      })}
    </g>
  )
}

/** The built part of the stage under way, and the glowing line where work is happening. */
function UnderWay({ stage, id, painted, delay }) {
  const Shape = SHAPES[stage.key]
  const b = FRONT[stage.key]
  const f = stage.fraction
  const t = { duration: 1.6, delay, ease: EASE }
  const a = AURA[stage.key]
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
      <rect className="hp-aura hp-built" style={{ '--d': `${delay}s` }} x={a.x} y={a.y} width={a.w} height={a.h} rx="16" />
      <g className="hp-todo hp-wip">
        <Shape id={id} painted={painted} />
      </g>
      <g className="hp-built" clipPath={`url(#${id}-wip)`} style={{ '--d': `${delay}s` }}>
        <Shape id={id} painted={painted} />
      </g>
      {stage.key === 'electrical' && (
        <g className="hp-built" style={{ '--d': `${delay}s` }}>
          <path className="hp-current" d="M106 157 Q132 178 158 170" />
          <path className="hp-current" d="M86 157 Q60 174 28 166" style={{ animationDelay: '-0.5s' }} />
        </g>
      )}
      <g className="hp-built" style={{ '--d': `${delay + 1.2}s` }}>
        <Drops stage={stage} />
      </g>
      <motion.g initial={shift.initial} animate={shift.animate} transition={t}>
        <line className="hp-front" {...line} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle key={i} className="hp-spark" cx={midX + (i - 2.5) * 12} cy={midY} r="2" style={{ '--i': i, '--sx': `${(i - 2.5) * 7}px` }} />
        ))}
      </motion.g>
    </>
  )
}

/** A small site worker in a hard hat. pose "hammer" swings a hammer; "barrow" pushes a wheelbarrow. */
function Worker({ pose = 'hammer', d = 0 }) {
  const barrow = pose === 'barrow'
  return (
    <g className={barrow ? 'hp-bob' : undefined}>
      <g transform="translate(-2.5 -11)">
        <line className={`hp-leg ${barrow ? 'hp-step' : ''}`} x1="0" y1="0" x2="-0.6" y2="11" />
      </g>
      <g transform="translate(2.5 -11)">
        <line className={`hp-leg ${barrow ? 'hp-step hp-step-b' : ''}`} x1="0" y1="0" x2="0.6" y2="11" />
      </g>
      <rect className="hp-vest" x="-5" y="-22.5" width="10" height="12.5" rx="2.6" />
      <rect className="hp-stripe" x="-5" y="-17.4" width="10" height="1.7" />
      <circle className="hp-skin" cx="0" cy="-26.4" r="3.6" />
      <path className="hp-helmet" d="M-4.7 -26.8 a4.7 4.7 0 0 1 9.4 0 Z" />
      <rect className="hp-helmet" x="-5.8" y="-27.4" width="11.6" height="1.5" rx="0.75" />
      {barrow ? (
        <>
          <line className="hp-arm" x1="2" y1="-19" x2="9" y2="-13" />
          <line className="hp-handle" x1="7" y1="-13.5" x2="14" y2="-9.5" />
          <path className="hp-tray" d="M12 -12 L30 -12 L26 -4.5 L15 -4.5Z" />
          <path className="hp-load" d="M14 -12 Q21 -18 28 -12Z" />
          <line className="hp-handle" x1="16" y1="-4.5" x2="16" y2="-0.5" />
          <g transform="translate(26.5 -2.8)">
            <g className="hp-wheel">
              <circle className="hp-tyre" r="2.8" />
              <line className="hp-spoke" x1="-2.8" y1="0" x2="2.8" y2="0" />
            </g>
          </g>
        </>
      ) : (
        <g transform="translate(3 -20)">
          <g className="hp-swing" style={{ animationDelay: `${d}s` }}>
            <line className="hp-arm" x1="0" y1="0" x2="7" y2="3" />
            <line className="hp-handle" x1="7" y1="3" x2="10" y2="-6" />
            <rect className="hp-hammer" x="7" y="-9" width="7" height="3.6" rx="0.8" transform="rotate(18 10.5 -7.2)" />
          </g>
          <g className="hp-impact" style={{ animationDelay: `${d}s` }}>
            <path d="M15 -2 l2 -2 M16 1 l3 0 M15 4 l2 2" />
          </g>
        </g>
      )}
    </g>
  )
}

/** Where the hammering worker stands for the stage under way: [x, y, facesLeft]. */
function hammerSpot(stage) {
  const fr = frontOf(stage)
  switch (stage.key) {
    case 'foundation':
      return [clamp(fr.x + 16, 150, 424), GROUND, true]
    case 'plinth':
    case 'walls': {
      const plank = [...PLANKS].reverse().find((y) => y >= fr.y - 4) ?? PLANKS[0]
      return [129, plank, false]
    }
    case 'electrical':
      return [129, 218, false]
    case 'plumbing':
      return [312, 113, false]
    default:
      return [214, GROUND, false]
  }
}

/** A small car with its lights on, driving along the road behind the house. */
function Car() {
  return (
    <g className="hp-car">
      <g transform={`translate(0 ${GROUND})`}>
        <path className="hp-beam" d="M27 -7 L78 -15 L78 3 Z" />
        <path className="hp-carbody" d="M0 -3 V-9 Q1 -11 4 -11 L8 -11 L12 -17 Q13 -18 15 -18 L23 -18 Q25 -18 26 -16 L29 -11 Q30 -10 30 -8 V-3 Z" />
        <rect className="hp-glass" x="13.5" y="-16" width="5.5" height="4.6" rx="0.8" />
        <rect className="hp-glass" x="20.3" y="-16" width="5.4" height="4.6" rx="0.8" />
        <circle className="hp-lit" cx="29" cy="-8" r="1.3" />
        <circle className="hp-taillight" cx="0.8" cy="-8" r="1.1" />
        <circle className="hp-tyre" cx="7" cy="-2.6" r="2.8" />
        <circle className="hp-tyre" cx="24" cy="-2.6" r="2.8" />
      </g>
    </g>
  )
}

/** A few birds crossing the sky, flapping as they go. */
function Birds() {
  return (
    <g className="hp-birds">
      {[
        [0, 52, 1],
        [16, 44, 0.8],
        [30, 56, 0.9],
      ].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <path className="hp-bird" style={{ animationDelay: `${-i * 0.23}s` }} d="M-6 0 Q-3 -4 0 0 Q3 -4 6 0" />
        </g>
      ))}
    </g>
  )
}

const SKY = makeStars({ seed: 41, count: 70, x0: -620, x1: 560, y0: 6, y1: 200 })
const CITY = makeSkyline({ seed: 23, x0: -640, x1: 600, baseY: GROUND, minH: 26, maxH: 104, minW: 24, maxW: 66, windowChance: 0.22 })
const SCAN = 1.25

export default function HouseProgress({ stages, viewBox = '0 0 560 320', preserveAspectRatio = 'xMidYMax meet', className = '', instant = false }) {
  const id = `hp${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const reduce = useReducedMotion()
  const painted = stages[5]?.status === 'completed'
  const finished = stages.every((s) => s.status === 'completed')
  const wip = stages.findIndex((s) => s.status === 'in_progress')
  const wipStage = wip >= 0 ? stages[wip] : null
  const lit = stages[3]?.status === 'completed'
  // instant: no opening scan and no waiting, for scenes driven by scrolling
  const scan = reduce || instant ? 0 : SCAN
  const step = instant ? 0.08 : 0.32
  let order = 0
  const delays = stages.map((s) => (s.status === 'completed' ? scan + 0.1 + order++ * step : 0))
  const wipDelay = instant ? 0.15 : scan + 0.1 + order * step
  const spot = wipStage ? hammerSpot(wipStage) : null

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
        <pattern id={`${id}-grid`} width="12" height="12" patternUnits="userSpaceOnUse" x="0" y="10">
          <path d="M12 0H0V12" fill="none" stroke="var(--hp-grid)" strokeWidth="0.6" />
        </pattern>
        <radialGradient id={`${id}-gridfade`} cx="50%" cy="60%" r="55%">
          <stop offset="0%" stopColor="#fff" stopOpacity="1" />
          <stop offset="70%" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-gridmask`} maskContentUnits="userSpaceOnUse">
          <rect x="70" y="40" width="400" height="262" fill={`url(#${id}-gridfade)`} />
        </mask>
        <linearGradient id={`${id}-scanline`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--home-a)" stopOpacity="0" />
          <stop offset="20%" stopColor="var(--home-a)" stopOpacity="1" />
          <stop offset="80%" stopColor="var(--home-a)" stopOpacity="1" />
          <stop offset="100%" stopColor="var(--home-a)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-scanglow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--home-a)" stopOpacity="0" />
          <stop offset="100%" stopColor="var(--home-a)" stopOpacity="0.28" />
        </linearGradient>
        <clipPath id={`${id}-scan`}>
          {reduce || instant ? (
            <rect x="-700" y="-60" width="1400" height="420" />
          ) : (
            <motion.rect x="-700" initial={{ y: GROUND + 24, height: 0 }} animate={{ y: -60, height: 420 }} transition={{ duration: scan, ease: [0.45, 0, 0.3, 1] }} width="1400" />
          )}
        </clipPath>
      </defs>

      {/* sky: far layer */}
      <g className="hp-depth" style={{ '--z': 3 }}>
        <Stars stars={SKY} />
        <circle cx="252" cy="62" r="52" fill={`url(#${id}-moon)`} className="hp-glow" />
        <circle cx="252" cy="62" r="12" fill="var(--hp-moon)" opacity="0.95" />
        <Cloud x={180} y={78} s={0.5} t={80} d={-20} dx={120} />
        <Cloud x={-260} y={60} s={0.7} t={95} d={-50} dx={160} />
        <Birds />
      </g>

      {/* city and the road behind the house */}
      <g className="hp-depth" style={{ '--z': 7 }}>
        <g opacity="0.6">
          <Skyline data={CITY} fill="var(--skyline-far)" baseY={GROUND} />
        </g>
        <Car />
      </g>

      {/* the plot: ground, house, workers */}
      <g className="hp-depth" style={{ '--z': 13 }}>
        <rect x="-700" y={GROUND} width="1400" height="80" fill="var(--skyline-near)" />
        <line x1="-700" y1={GROUND} x2="700" y2={GROUND} stroke="var(--steel-soft)" strokeOpacity="0.35" />
        {lit && <ellipse cx="270" cy="290" rx="210" ry="14" className="hp-halo" />}

        <g clipPath={`url(#${id}-scan)`}>
          {!finished && <rect x="70" y="40" width="400" height="262" fill={`url(#${id}-grid)`} mask={`url(#${id}-gridmask)`} className="hp-grid" />}

          {/* scaffolding while the frame is going up */}
          {wip >= 1 && wip <= 4 && (
            <g className="hp-scaffold hp-built" strokeWidth="1.6" style={{ '--d': `${wipDelay}s` }}>
              <line x1="120" y1={GROUND} x2="120" y2="112" />
              <line x1="140" y1={GROUND} x2="140" y2="112" />
              {PLANKS.map((y) => (
                <line key={y} x1="114" y1={y} x2="146" y2={y} />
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
        </g>

        {/* the blueprint being drawn: a glowing line sweeping up the plot */}
        {!reduce && !instant && (
          <motion.g
            initial={{ y: 0, opacity: 0 }}
            animate={{ y: -(GROUND - 60), opacity: [0, 1, 1, 0] }}
            transition={{ y: { duration: scan, ease: [0.45, 0, 0.3, 1] }, opacity: { duration: scan + 0.25, times: [0, 0.08, 0.8, 1] } }}
          >
            <rect x="80" y={GROUND - 26} width="380" height="26" fill={`url(#${id}-scanglow)`} />
            <rect x="80" y={GROUND - 1} width="380" height="2" fill={`url(#${id}-scanline)`} className="hp-scanline" />
          </motion.g>
        )}

        {/* the people at work */}
        {!finished && (
          <g className="hp-built" style={{ '--d': `${wipDelay + 0.6}s` }}>
            <g transform={`translate(150 ${GROUND + 16}) scale(1.2)`}>
              <g className="hp-patrol" style={{ '--dist': '170px' }}>
                <Worker pose="barrow" />
              </g>
            </g>
            {spot && (
              <g transform={`translate(${spot[0]} ${spot[1]}) scale(${spot[2] ? -1.2 : 1.2} 1.2)`}>
                <Worker pose="hammer" />
              </g>
            )}
          </g>
        )}
      </g>

      {/* crane: nearest layer */}
      {!finished && (
        <g className="hp-depth" style={{ '--z': 17 }}>
          <Crane x={505} y={GROUND} scale={0.6} travel={-170} hookRest={66} lift={44} />
        </g>
      )}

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
