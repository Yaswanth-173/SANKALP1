import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { Crane, HouseBuild } from './fx/ConstructionScene.jsx'
import { TiltCard } from './fx/interactive.jsx'

// Four illustrated moments. Card colours follow the day: night (the idea),
// blueprint blue (design), sunrise on site (work), sunset at home (done).
// Illustration colours are fixed per card so they look the same in both themes.

function IdeaArt({ on }) {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <radialGradient id="idea-glow">
          <stop offset="0%" stopColor="#ffd166" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#ffd166" stopOpacity="0" />
        </radialGradient>
      </defs>
      {[[30, 20], [205, 30], [60, 60], [190, 75], [18, 95], [225, 110]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.3" fill="#fff6dd" className="fx-twinkle" style={{ '--d': `${i * 0.6}s` }} />
      ))}
      <circle cx="120" cy="52" r="46" fill="url(#idea-glow)" className="fx-pulse-glow" />
      <path d="M104 74c0-7-12-12-12-27a28 28 0 1 1 56 0c0 15-12 20-12 27z" stroke="#ffd166" strokeWidth="2.4" fill="rgba(255,209,102,0.14)" />
      <path d="M110 80h20M112 86h16M116 92h8" stroke="#ffd166" strokeWidth="2.4" />
      <path d="M112 60l4-10 4 8 4-8 4 10" stroke="#fff2c2" strokeWidth="1.8" />
      {[[120, 6, 120, -2], [82, 22, 74, 16], [158, 22, 166, 16], [72, 50, 62, 50], [168, 50, 178, 50]].map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1 + 4} x2={x2} y2={y2 + 4} stroke="#ffd166" strokeWidth="2" className="fx-twinkle" style={{ '--d': `${i * 0.3}s`, '--t': '2.4s' }} />
      ))}
      {/* sketch on paper */}
      <rect x="56" y="104" width="128" height="40" rx="3" fill="#f5efe1" opacity="0.92" />
      <g stroke="#1e2a5a" strokeWidth="1.6">
        <path d="M74 136v-14l16-10 16 10v14z" pathLength="1" className={on ? 'fx-draw' : 'opacity-0'} style={{ '--d': '0.3s' }} />
        <path d="M114 118h54M114 126h40M114 134h48" pathLength="1" className={on ? 'fx-draw' : 'opacity-0'} style={{ '--d': '0.9s' }} />
      </g>
    </svg>
  )
}

function BlueprintArt({ on }) {
  const draw = (d) => (on ? { className: 'fx-draw', style: { '--d': `${d}s` } } : { className: 'opacity-0' })
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" fill="none" stroke="#e6f0ff" strokeLinecap="round" strokeLinejoin="round">
      <g stroke="rgba(230,240,255,0.12)" strokeWidth="1">
        {Array.from({ length: 13 }, (_, i) => (
          <line key={`v${i}`} x1={i * 20} y1="0" x2={i * 20} y2="150" />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 20} x2="240" y2={i * 20} />
        ))}
      </g>
      {/* house elevation */}
      <path d="M40 128V70l52-34 52 34v58z" strokeWidth="2" pathLength="1" {...draw(0.1)} />
      <path d="M58 128V100h20v28M104 84h24v20h-24z M54 82h22v18H54z" strokeWidth="1.6" pathLength="1" {...draw(0.9)} />
      <path d="M40 140h104M40 136v8M144 136v8" strokeWidth="1.2" pathLength="1" {...draw(1.5)} />
      <text x="92" y="149" fill="#e6f0ff" stroke="none" fontSize="7" textAnchor="middle" opacity={on ? 0.8 : 0}>
        12.0 m
      </text>
      {/* materials stacked beside the drawing */}
      <g stroke="none">
        {[
          [170, 122, '#d97745'],
          [196, 122, '#c9653a'],
          [183, 110, '#e08a55'],
          [170, 98, '#d97745'],
          [196, 98, '#c9653a'],
        ].map(([x, y, c], i) => (
          <rect key={i} x={x} y={y} width="24" height="10" rx="1.5" fill={c} className={on ? 'fx-appear' : 'opacity-0'} style={{ '--d': `${1.2 + i * 0.15}s` }} />
        ))}
        <rect x="168" y="62" width="30" height="34" rx="4" fill="#eef2f7" className={on ? 'fx-appear' : 'opacity-0'} style={{ '--d': '2s' }} />
        <text x="183" y="82" fontSize="7" fill="#1d4f8a" textAnchor="middle" fontWeight="700" className={on ? 'fx-appear' : 'opacity-0'} style={{ '--d': '2.1s' }}>
          CEMENT
        </text>
      </g>
    </svg>
  )
}

function SiteArt({ on }) {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" style={{ '--steel': '#ffd166', '--steel-soft': 'rgba(255,209,102,0.55)', '--win-lit': '#fff2c2' }}>
      <circle cx="70" cy="128" r="46" fill="#ffd27a" opacity="0.35" className="fx-pulse-glow" />
      {on && <Crane x={196} y={140} scale={0.27} travel={-200} hookRest={150} lift={90} />}
      {/* a wall going up, brick by brick */}
      <g>
        {Array.from({ length: 4 }, (_, row) =>
          Array.from({ length: 5 }, (_, col) => {
            const i = row * 5 + col
            return (
              <rect
                key={i}
                x={30 + col * 20 + (row % 2 ? 10 : 0)}
                y={128 - row * 10}
                width="18"
                height="8"
                rx="1"
                fill={i % 3 ? '#c2571a' : '#d96a26'}
                className={on ? 'fx-appear' : 'opacity-0'}
                style={{ '--d': `${0.2 + i * 0.12}s` }}
              />
            )
          }),
        )}
      </g>
      {/* hard hat */}
      <g transform="translate(150 112)" className={on ? 'fx-appear' : 'opacity-0'} style={{ '--d': '2.4s' }}>
        <path d="M0 18a16 16 0 0 1 32 0z" fill="#ffd166" />
        <rect x="-4" y="17" width="40" height="5" rx="2.5" fill="#f0b429" />
        <path d="M16 3v14" stroke="#c88a10" strokeWidth="2" />
      </g>
      <rect x="0" y="137" width="240" height="13" fill="rgba(60,30,10,0.45)" />
    </svg>
  )
}

function HomeArt({ on }) {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" style={{ '--steel': '#ffd9a0', '--steel-soft': 'rgba(255,217,160,0.5)', '--win-lit': '#ffe08a', '--wall': 'rgba(255,217,160,0.08)', '--house-wall': '#2b1d3d' }}>
      <circle cx="196" cy="34" r="22" fill="#fff1d0" opacity="0.12" className="fx-pulse-glow" />
      <circle cx="196" cy="34" r="11" fill="#fff1d0" opacity="0.92" />
      {[[30, 20], [70, 40], [140, 18], [110, 50], [20, 60]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.2" fill="#fff6dd" className="fx-twinkle" style={{ '--d': `${i * 0.5}s` }} />
      ))}
      {on && <HouseBuild x={62} y={140 - 260 * 0.36} scale={0.36} delay={0} />}
      {/* tree */}
      <g transform="translate(200 140)">
        <rect x="-2" y="-22" width="4" height="22" fill="#4a2c1a" />
        <g className="fx-sway" style={{ animationDuration: '5s' }}>
          <circle cx="0" cy="-34" r="16" fill="#2f5d3a" />
          <circle cx="-9" cy="-26" r="10" fill="#3b7048" />
          <circle cx="9" cy="-27" r="10" fill="#2a5233" />
        </g>
      </g>
      <rect x="0" y="140" width="240" height="10" fill="#22152f" />
    </svg>
  )
}

const frames = [
  {
    title: 'The Idea',
    copy: 'Every build starts as a plan and a budget.',
    bg: 'linear-gradient(160deg, #070b1c 0%, #121b45 55%, #24306a 100%)',
    Art: IdeaArt,
  },
  {
    title: 'Design & Materials',
    copy: 'Drawings take shape, materials are selected and priced.',
    bg: 'linear-gradient(160deg, #0b2447 0%, #13396b 55%, #1d5596 100%)',
    Art: BlueprintArt,
  },
  {
    title: 'Professionals at Work',
    copy: 'Approved teams build on site while you follow every update.',
    bg: 'linear-gradient(170deg, #1d2a4f 0%, #6b3a3a 50%, #d9822b 100%)',
    Art: SiteArt,
  },
  {
    title: 'The Completed Home',
    copy: 'Built with clarity, handed over with confidence.',
    bg: 'linear-gradient(170deg, #1b1033 0%, #4a2353 50%, #e0782a 100%)',
    Art: HomeArt,
  },
]

function StoryCard({ frame, index }) {
  const ref = useRef(null)
  const on = useInView(ref, { once: true, amount: 0.45 })
  const { Art } = frame
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.8, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
      className="w-[82vw] shrink-0 snap-center sm:w-auto"
    >
      <TiltCard className="h-full overflow-hidden rounded-3xl border border-white/10 shadow-[0_30px_70px_-35px_rgba(0,0,0,0.8)]">
        <div className="relative flex h-full flex-col" style={{ background: frame.bg }}>
          <div className="relative h-52 px-4 pt-6 sm:h-56">
            <Art on={on} />
          </div>
          <div className="relative flex flex-1 flex-col bg-gradient-to-t from-black/45 to-transparent p-6 pt-4">
            <span className="font-display text-sm font-semibold text-white/50">{String(index + 1).padStart(2, '0')}</span>
            <h3 className="mt-1 font-display text-xl font-semibold text-white">{frame.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/75">{frame.copy}</p>
          </div>
        </div>
      </TiltCard>
    </motion.div>
  )
}

function VisualStorySection() {
  return (
    <section className="relative overflow-hidden bg-navy-950 py-28 sm:py-36">
      <div className="mx-auto max-w-3xl px-5 text-center sm:px-8">
        <motion.span
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.6 }}
          className="text-xs font-semibold uppercase tracking-[0.4em] text-gold-600 dark:text-gold-400"
        >
          From Blueprint to Home
        </motion.span>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="mt-4 font-display text-3xl font-semibold text-ink sm:text-5xl"
        >
          A story told in <span className="text-shimmer">one continuous build</span>
        </motion.h2>
      </div>

      <div className="mx-auto mt-16 flex max-w-7xl snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-6 [scrollbar-width:none] sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-8 xl:grid-cols-4 [&::-webkit-scrollbar]:hidden">
        {frames.map((frame, i) => (
          <StoryCard key={frame.title} frame={frame} index={i} />
        ))}
      </div>
    </section>
  )
}

export default VisualStorySection
