import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Crane, HouseBuild } from '../fx/ConstructionScene.jsx'

// One moving drawing per kind of account, in the style of the landing page's
// construction scene. Every drawing uses the account colour (--role-a/-b from
// .role-theme), so the same parts change colour when the account changes.
// Local coordinates: 560 x 440, the ground is the bottom edge (y = 436).

const GROUND = 436

// The landing scene's parts (house, crane) read --steel; point it at the account colour.
const TINT = {
  '--steel': 'color-mix(in oklab, var(--role-a) 70%, var(--role-ink))',
  '--steel-soft': 'color-mix(in oklab, var(--role-a) 52%, transparent)',
  '--wall': 'color-mix(in oklab, var(--role-a) 10%, transparent)',
}

function Scene({ children, gradientId }) {
  return (
    <svg viewBox="0 0 560 440" className="h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={`${gradientId}-fill`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--role-a)" />
          <stop offset="100%" stopColor="var(--role-b)" />
        </linearGradient>
        <radialGradient id={`${gradientId}-glow`}>
          <stop offset="0%" stopColor="var(--role-a)" stopOpacity="0.5" />
          <stop offset="60%" stopColor="var(--role-b)" stopOpacity="0.12" />
          <stop offset="100%" stopColor="var(--role-b)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="280" cy={GROUND} rx="300" ry="70" fill={`url(#${gradientId}-glow)`} className="fx-pulse-glow" />
      <g style={TINT}>{children}</g>
    </svg>
  )
}

/** Repeats a motion: the same `duration`, each part starting at its own fraction `at`. */
const loop = (duration, at, hold = 0.9) => ({
  duration,
  times: [0, at, Math.min(at + 0.04, hold - 0.01), hold, Math.min(hold + 0.06, 1), 1],
  repeat: Infinity,
  ease: 'easeOut',
})

function Tree({ x, s = 1, d = 0 }) {
  return (
    <g transform={`translate(${x} ${GROUND}) scale(${s})`}>
      <g className="rs-sway" style={{ '--d': `${d}s`, '--t': '4.6s' }}>
        <rect x="-3.5" y="-50" width="7" height="50" rx="2.5" fill="var(--steel-soft)" />
        <circle cx="-15" cy="-56" r="17" fill="var(--house-wall)" stroke="var(--steel-soft)" strokeWidth="2" />
        <circle cx="15" cy="-58" r="18" fill="var(--house-wall)" stroke="var(--steel-soft)" strokeWidth="2" />
        <circle cx="0" cy="-76" r="24" fill="var(--house-wall)" stroke="var(--steel-soft)" strokeWidth="2" />
        <circle cx="-7" cy="-82" r="4" fill="var(--role-a)" opacity="0.55" className="fx-twinkle" style={{ '--t': '3s' }} />
      </g>
    </g>
  )
}

/** A map pin that bounces, with rings spreading from its tip. */
function Pin({ x, y, id }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="0" rx="14" ry="5" fill="none" stroke="var(--role-a)" strokeWidth="2" className="rs-ping" />
      <ellipse cx="0" cy="0" rx="14" ry="5" fill="none" stroke="var(--role-b)" strokeWidth="2" className="rs-ping" style={{ '--d': '1.2s' }} />
      <g className="rs-float" style={{ '--t': '1.8s', '--dy': '-9px' }}>
        <path d="M0 0 C-5 -9 -19 -21 -19 -35 A19 19 0 1 1 19 -35 C19 -21 5 -9 0 0Z" fill={`url(#${id}-fill)`} />
        <circle cx="0" cy="-35" r="7.5" fill="var(--house-wall)" />
      </g>
    </g>
  )
}

/* ---------------- Homeowner: the house builds itself, again and again ---------------- */

export function HomeownerScene() {
  const reduce = useReducedMotion()
  const [cycle, setCycle] = useState(0)
  useEffect(() => {
    if (reduce) return undefined
    const timer = setInterval(() => setCycle((c) => c + 1), 12000)
    return () => clearInterval(timer)
  }, [reduce])

  return (
    <Scene gradientId="rs-home">
      <Tree x={52} s={1.05} />
      <Tree x={512} s={0.82} d={-1.4} />
      <AnimatePresence mode="wait">
        <motion.g key={cycle} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
          <HouseBuild x={120} y={GROUND - 260} scale={1} delay={0.15} />
        </motion.g>
      </AnimatePresence>
      <Pin x={280} y={150} id="rs-home" />
      {/* garden lights along the path */}
      {[150, 205, 355, 410].map((cx, i) => (
        <circle key={cx} cx={cx} cy={GROUND + 6} r="2.6" fill="var(--win-lit)" className="fx-twinkle" style={{ '--d': `${i * 0.4}s`, '--t': '2.2s' }} />
      ))}
    </Scene>
  )
}

/* ---------------- Supervisor: a site under way and a checklist ticking off ---------------- */

const SV_COLUMNS = [70, 146, 222, 298]
const SV_FLOORS = [GROUND, 376, 316, 256]

export function SupervisorScene() {
  const reduce = useReducedMotion()
  const windows = []
  for (let f = 0; f < 3; f += 1) {
    for (let c = 0; c < 3; c += 1) windows.push({ x: SV_COLUMNS[c] + 12, y: SV_FLOORS[f + 1] + 12, i: windows.length })
  }
  const rows = [322, 352, 382, 412]
  return (
    <Scene gradientId="rs-sv">
      <Crane x={458} y={GROUND} scale={0.6} travel={-210} hookRest={118} lift={78} jib={330} />

      {/* the building: slabs, columns and beams draw in, then rooms light up floor by floor */}
      <rect x="58" y={GROUND - 4} width="254" height="8" rx="2" fill="var(--steel-soft)" className="fx-appear" />
      {windows.map((w) => (
        <motion.rect
          key={w.i}
          x={w.x}
          y={w.y}
          width="52"
          height="36"
          rx="2"
          fill="var(--win-lit)"
          initial={{ opacity: 0.06 }}
          animate={reduce ? { opacity: 0.8 } : { opacity: [0.06, 0.06, 0.85, 0.85, 0.06, 0.06] }}
          transition={reduce ? undefined : loop(11, 0.12 + w.i * 0.07, 0.9)}
        />
      ))}
      <g stroke="var(--steel)" strokeLinecap="round" fill="none">
        {SV_COLUMNS.map((cx, i) => (
          <line key={cx} x1={cx} y1={GROUND} x2={cx} y2="250" strokeWidth="5" pathLength="1" className="fx-draw" style={{ '--d': `${0.1 + i * 0.1}s` }} />
        ))}
        {SV_FLOORS.slice(1).map((fy, i) => (
          <line key={fy} x1="62" y1={fy} x2="306" y2={fy} strokeWidth="4.5" pathLength="1" className="fx-draw" style={{ '--d': `${0.5 + i * 0.15}s` }} />
        ))}
        <line x1="62" y1="250" x2="306" y2="250" strokeWidth="4.5" pathLength="1" className="fx-draw" style={{ '--d': '0.95s' }} />
      </g>
      <g stroke="var(--steel-soft)" strokeWidth="1.5" fill="none">
        <line x1="70" y1={GROUND} x2="146" y2="376" pathLength="1" className="fx-draw" style={{ '--d': '1.1s' }} />
        <line x1="222" y1="376" x2="298" y2={GROUND} pathLength="1" className="fx-draw" style={{ '--d': '1.2s' }} />
        <line x1="146" y1="316" x2="222" y2="256" pathLength="1" className="fx-draw" style={{ '--d': '1.3s' }} />
      </g>
      <Pin x={184} y={244} id="rs-sv" />

      {/* the supervisor's checklist */}
      <g className="rs-float" style={{ '--t': '5s', '--dy': '-6px' }}>
        <rect x="330" y="290" width="164" height="150" rx="14" fill="var(--house-wall)" stroke="var(--role-a)" strokeWidth="2.5" />
        <rect x="388" y="280" width="48" height="16" rx="5" fill={`url(#rs-sv-fill)`} />
        {rows.map((ry, i) => (
          <g key={ry}>
            <rect x="346" y={ry - 10} width="18" height="18" rx="5" fill="none" stroke="var(--steel-soft)" strokeWidth="2" />
            <rect x="374" y={ry - 4} width="104" height="7" rx="3.5" fill="var(--steel-soft)" opacity="0.35" />
            <motion.rect
              x="374"
              y={ry - 4}
              width="104"
              height="7"
              rx="3.5"
              fill={`url(#rs-sv-fill)`}
              style={{ transformBox: 'fill-box', transformOrigin: 'left center' }}
              initial={{ scaleX: 0 }}
              animate={reduce ? { scaleX: 1 } : { scaleX: [0, 0, 1, 1, 0, 0] }}
              transition={reduce ? undefined : loop(7, 0.1 + i * 0.17, 0.88)}
            />
            <motion.path
              d={`M349 ${ry - 1} l5 5 l9 -11`}
              fill="none"
              stroke="var(--role-a)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={reduce ? { pathLength: 1 } : { pathLength: [0, 0, 1, 1, 0, 0] }}
              transition={reduce ? undefined : loop(7, 0.12 + i * 0.17, 0.88)}
            />
          </g>
        ))}
      </g>
    </Scene>
  )
}

/* ---------------- Contractor: a wall laid brick by brick, a hammer at work ---------------- */

const BRICK_W = 46
const BRICK_H = 20
const BRICKS = (() => {
  const out = []
  for (let row = 0; row < 6; row += 1) {
    const x0 = row % 2 ? 128 : 104
    for (let c = 0; c < 5; c += 1) out.push({ x: x0 + c * (BRICK_W + 4), y: GROUND - (row + 1) * (BRICK_H + 4), i: out.length })
  }
  return out
})()

const SPARKS = [
  [-26, -18],
  [-14, -30],
  [0, -34],
  [14, -30],
  [26, -18],
  [-30, -4],
  [30, -4],
]

/** A counter that goes up every `ms` (stays 0 for reduced motion). */
function useCycle(ms) {
  const reduce = useReducedMotion()
  const [n, setN] = useState(0)
  useEffect(() => {
    if (reduce) return undefined
    const timer = setInterval(() => setN((c) => c + 1), ms)
    return () => clearInterval(timer)
  }, [ms, reduce])
  return n
}

export function ContractorScene() {
  const reduce = useReducedMotion()
  const cycle = useCycle(9000)
  return (
    <Scene gradientId="rs-ct">
      {/* the wall: laid brick by brick, then cleared and laid again */}
      <AnimatePresence mode="wait">
        <motion.g key={cycle} exit={{ opacity: 0, transition: { duration: 0.5 } }}>
      {BRICKS.map((b) => (
        <motion.g
          key={b.i}
          initial={reduce ? false : { opacity: 0, y: -46 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 + b.i * 0.18, type: 'spring', stiffness: 300, damping: 15 }}
        >
          <rect
            x={b.x}
            y={b.y}
            width={BRICK_W}
            height={BRICK_H}
            rx="3"
            fill="color-mix(in oklab, var(--role-a) 28%, var(--house-wall))"
            stroke="var(--role-a)"
            strokeWidth="1.6"
          />
          <line x1={b.x + 6} y1={b.y + 5} x2={b.x + 20} y2={b.y + 5} stroke="var(--role-ink)" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
        </motion.g>
      ))}
        </motion.g>
      </AnimatePresence>

      {/* hard hat, floating above the work */}
      <g transform="translate(232 222)">
        <g className="rs-float" style={{ '--t': '3.2s', '--dy': '-10px' }}>
          <path d="M-36 0 A36 32 0 0 1 36 0 Z" fill={`url(#rs-ct-fill)`} />
          <rect x="-46" y="-3" width="92" height="9" rx="4.5" fill="var(--role-a)" />
          <path d="M0 -31 V-4 M-16 -26 Q-20 -12 -18 -4 M16 -26 Q20 -12 18 -4" stroke="var(--house-wall)" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.6" />
        </g>
      </g>

      {/* the plank, the nail and the hammer */}
      <rect x="404" y="414" width="150" height="22" rx="3" fill="color-mix(in oklab, var(--role-b) 30%, var(--house-wall))" stroke="var(--steel-soft)" strokeWidth="1.5" />
      <line x1="472" y1="400" x2="472" y2="416" stroke="var(--steel-soft)" strokeWidth="3" />
      <rect x="464" y="396" width="16" height="4" rx="1" fill="var(--steel)" />
      {SPARKS.map(([sx, sy], i) => (
        <circle
          key={i}
          cx="472"
          cy="394"
          r={i % 2 ? 2.2 : 3}
          fill={i % 3 ? 'var(--win-lit)' : 'var(--role-b)'}
          className="rs-spark"
          style={{ '--sx': `${sx}px`, '--sy': `${sy}px` }}
        />
      ))}
      <g className="rs-hammer">
        <rect x="484" y="347" width="72" height="10" rx="5" fill="color-mix(in oklab, var(--role-b) 45%, var(--house-wall))" stroke="var(--steel-soft)" strokeWidth="1.2" />
        <rect x="532" y="345" width="22" height="14" rx="5" fill="var(--role-b)" opacity="0.85" />
        <rect x="461" y="342" width="24" height="46" rx="3" fill="var(--steel)" />
        <rect x="458" y="384" width="30" height="12" rx="2.5" fill="var(--role-a)" />
        <path d="M461 346 Q448 344 444 330" stroke="var(--steel)" strokeWidth="6" fill="none" strokeLinecap="round" />
      </g>

      {/* dust from the work */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle
          key={i}
          cx={130 + i * 46}
          cy={GROUND - 4}
          r={1.4 + (i % 3) * 0.6}
          fill="var(--role-a)"
          className="fx-rise"
          style={{ '--d': `${i * 1.3}s`, '--t': `${6 + (i % 3) * 2}s`, '--dx': `${(i % 2 ? 1 : -1) * 24}px`, '--o': 0.6 }}
        />
      ))}
    </Scene>
  )
}

/* ---------------- Supplier: a loaded truck on its way to the site ---------------- */

export function SupplierScene() {
  const wheel = (cx) => (
    <g key={cx}>
      <circle cx={cx} cy="400" r="22" fill="var(--ground)" stroke="var(--steel-soft)" strokeWidth="3" />
      <g className="rs-spin" style={{ '--t': '0.7s' }}>
        <circle cx={cx} cy="400" r="11" fill="none" stroke="var(--role-a)" strokeWidth="3" />
        <path d={`M${cx - 11} 400 H${cx + 11} M${cx} 389 V411`} stroke="var(--role-a)" strokeWidth="2.4" />
      </g>
      <circle cx={cx} cy="400" r="3.5" fill="var(--role-ink)" />
    </g>
  )
  return (
    <Scene gradientId="rs-ms">
      {/* the road rushing past */}
      <rect x="-40" y="420" width="640" height="20" fill="color-mix(in oklab, var(--house-wall) 80%, transparent)" />
      <g className="rs-road">
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={-40 + i * 60} y="428.5" width="30" height="3" rx="1.5" fill="var(--role-a)" opacity="0.75" />
        ))}
      </g>
      {[300, 330, 352, 376].map((ly, i) => (
        <line
          key={ly}
          x1="60"
          y1={ly}
          x2="110"
          y2={ly}
          stroke={i % 2 ? 'var(--role-b)' : 'var(--role-a)'}
          strokeWidth="2.5"
          strokeLinecap="round"
          className="rs-speed"
          style={{ '--d': `${i * 0.27}s`, '--t': `${0.9 + (i % 2) * 0.3}s` }}
        />
      ))}

      {/* exhaust */}
      {[0, 0.6, 1.2].map((d) => (
        <circle key={d} cx="92" cy="382" r="7" fill="var(--steel-soft)" opacity="0.4" className="rs-puff" style={{ '--d': `${d}s` }} />
      ))}

      {/* headlight beam */}
      <defs>
        <linearGradient id="rs-ms-beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--win-lit)" stopOpacity="0.7" />
          <stop offset="100%" stopColor="var(--win-lit)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M446 358 L580 330 L580 402 L446 372 Z" fill="url(#rs-ms-beam)" className="rs-beam" />

      <g className="rs-bob">
        {/* flatbed with cement bags */}
        <rect x="98" y="362" width="236" height="12" rx="3" fill="var(--steel-soft)" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={`b${i}`}>
            <rect x={106 + i * 45} y="330" width="41" height="32" rx="9" fill="color-mix(in oklab, var(--role-a) 22%, var(--house-wall))" stroke="var(--role-a)" strokeWidth="2" />
            <rect x={116 + i * 45} y="342" width="21" height="6" rx="3" fill="var(--role-a)" opacity="0.7" />
          </g>
        ))}
        {[0, 1, 2, 3].map((i) => (
          <g key={`t${i}`}>
            <rect x={128 + i * 45} y="299" width="41" height="32" rx="9" fill="color-mix(in oklab, var(--role-b) 22%, var(--house-wall))" stroke="var(--role-b)" strokeWidth="2" />
            <rect x={138 + i * 45} y="311" width="21" height="6" rx="3" fill="var(--role-b)" opacity="0.7" />
          </g>
        ))}
        <path d="M104 334 Q220 286 332 334" stroke="var(--role-ink)" strokeWidth="2" fill="none" strokeDasharray="6 5" opacity="0.6" />

        {/* cab */}
        <path d="M336 390 V318 Q336 300 354 300 H402 L438 338 Q446 346 446 358 V390 Z" fill="var(--house-wall)" stroke="var(--role-a)" strokeWidth="3" strokeLinejoin="round" />
        <path d="M350 312 H398 L426 342 H350 Z" fill="color-mix(in oklab, var(--role-b) 30%, transparent)" stroke="var(--role-ink)" strokeWidth="1.5" />
        <line x1="392" y1="348" x2="392" y2="384" stroke="var(--steel-soft)" strokeWidth="1.5" />
        <rect x="376" y="356" width="12" height="4" rx="2" fill="var(--role-a)" />
        <circle cx="442" cy="366" r="5" fill="var(--win-lit)" />
        <rect x="430" y="378" width="20" height="8" rx="2" fill="var(--steel-soft)" />
        {/* chassis */}
        <rect x="94" y="374" width="356" height="15" rx="4" fill="var(--house-wall)" stroke="var(--steel-soft)" strokeWidth="1.5" />
      </g>
      {[150, 206, 398].map(wheel)}
    </Scene>
  )
}

export const ROLE_SCENES = {
  homeowner: HomeownerScene,
  supervisor: SupervisorScene,
  contractor: ContractorScene,
  supplier: SupplierScene,
}
