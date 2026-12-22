import { AnimatePresence, animate, motion, useScroll, useTransform } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { SpotlightCard } from './fx/interactive.jsx'
import HouseProgress, { stageStates } from './home/HouseProgress.jsx'
import { Eyebrow, RevealHeading } from './landing/landingFx.jsx'

const stages = [
  {
    label: 'Plan',
    copy: 'Define the vision, scope and budget for the build.',
    icon: (
      <path d="M4 19V5a1 1 0 0 1 1-1h9l6 6v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z M14 4v6h6" />
    ),
  },
  {
    label: 'Design',
    copy: 'Turn the vision into detailed architectural drawings.',
    icon: <path d="M3 21 14 10m0 0 3.5-3.5a2.121 2.121 0 0 1 3 3L17 13m-3-3 3 3M4 21h4l10-10-4-4L4 17v4Z" />,
  },
  {
    label: 'Materials',
    copy: 'Source and track the right materials for every stage.',
    icon: (
      <path d="M3 7 12 3l9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4" />
    ),
  },
  {
    label: 'Professionals',
    copy: 'Connect with contractors, supervisors and workers.',
    icon: (
      <path d="M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0Zm-8 2a6 6 0 0 0-6 6v1h20v-1a6 6 0 0 0-6-6" />
    ),
  },
  {
    label: 'Construction',
    copy: 'Execution on-site, coordinated and tracked in real time.',
    icon: <path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6" />,
  },
  {
    label: 'Management',
    copy: 'Monitor progress, cost and quality from one place.',
    icon: <path d="M4 19V5m0 14h16M8 15v-4m4 4V9m4 6v-7" />,
  },
  {
    label: 'Completion',
    copy: 'Move into a home built with clarity and control.',
    icon: <path d="M3 11 12 4l9 7v8a1 1 0 0 1-1 1h-4v-6H8v6H4a1 1 0 0 1-1-1v-8Zm7 5 2 2 4-4" />,
  },
]

// How far the drawing is built while each stage's card is in the middle of
// the screen: the plan and design are still a blueprint, then it goes up.
const BUILT_AT = [null, null, 6, 22, 48, 82, 100]
const EASE = [0.16, 1, 0.3, 1]
const SKY = 'linear-gradient(180deg, var(--sky-1) 0%, var(--sky-2) 45%, var(--sky-3) 80%, var(--sky-4) 100%)'

/** A number that glides to each new value. */
function GlideNumber({ value }) {
  const ref = useRef(null)
  const from = useRef(value)
  useEffect(() => {
    const controls = animate(from.current, value, {
      duration: 1,
      ease: EASE,
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = String(Math.round(v))
      },
    })
    from.current = value
    return () => controls.stop()
  }, [value])
  return <span ref={ref}>{value}</span>
}

/** The house beside the stages: it builds up as the visitor scrolls. */
function BuildStage({ active }) {
  const pct = BUILT_AT[active] ?? 0
  const stages = useMemo(() => stageStates(BUILT_AT[active]), [active])
  const n = String(active + 1).padStart(2, '0')
  return (
    <div className="journey-stage grain relative h-full overflow-hidden rounded-[1.75rem] border border-ink/10 shadow-[0_40px_100px_-45px_rgba(234,180,36,0.45)]" style={{ background: SKY }}>
      <HouseProgress stages={stages} instant viewBox="40 0 520 320" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent" />

      <div className="absolute left-4 top-4 sm:left-5 sm:top-5">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -18, filter: 'blur(6px)' }}
            transition={{ duration: 0.5, ease: EASE }}
            className="home-glass rounded-2xl px-3.5 py-2"
          >
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.3em] text-gold-600 dark:text-gold-400">Stage {n}</p>
            <p className="font-display text-lg font-semibold text-ink sm:text-xl">{STAGE_NAMES[active]}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="home-glass absolute bottom-4 right-4 rounded-2xl px-4 py-2 text-right sm:bottom-5 sm:right-5">
        <p className="tnum font-display text-3xl font-bold leading-none text-ink sm:text-4xl">
          <GlideNumber value={pct} />
          <span className="text-lg text-ink/60">%</span>
        </p>
        <p className="mt-1 text-[11px] font-medium text-ink/60">built</p>
      </div>

      <div className="absolute bottom-5 left-5 flex items-center gap-1.5" aria-hidden="true">
        {BUILT_AT.map((_, i) => (
          <motion.span
            key={i}
            animate={{ width: i === active ? 22 : 7, opacity: i <= active ? 1 : 0.35 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="h-[7px] rounded-full bg-gold-400 shadow-[0_0_10px_rgba(246,196,83,0.6)]"
          />
        ))}
      </div>
    </div>
  )
}

const STAGE_NAMES = stages.map((s) => s.label)

function JourneySection() {
  const ref = useRef(null)
  const listRef = useRef(null)
  const [active, setActive] = useState(0)
  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ['start 0.6', 'end 0.5'],
  })
  const lineHeight = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])

  // The stage whose card crosses the middle of the screen is the one shown.
  useEffect(() => {
    const items = [...(listRef.current?.querySelectorAll('[data-stage]') || [])]
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number(e.target.dataset.stage))
      },
      // On phones the pinned house covers the top of the screen, so the card
      // counts as "current" lower down, where it is still in plain sight.
      { rootMargin: window.matchMedia('(min-width: 1024px)').matches ? '-48% 0px -48% 0px' : '-64% 0px -34% 0px' },
    )
    items.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <section id="journey" ref={ref} className="relative scroll-mt-20 bg-navy-950 px-5 pb-24 pt-14 sm:px-8 sm:pb-32 sm:pt-20">
      {/* faint blueprint texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.05] [mask-image:radial-gradient(ellipse_at_center,#000_20%,transparent_75%)]"
        style={{
          backgroundImage:
            'linear-gradient(var(--grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--grid-line) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      <div className="relative mx-auto max-w-3xl text-center">
        <Eyebrow>The Sankalp Journey</Eyebrow>
        <RevealHeading className="mt-4 font-display text-3xl font-semibold text-ink sm:text-5xl">
          One connected path, <span className="text-shimmer">from idea to home</span>
        </RevealHeading>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="mx-auto mt-4 max-w-xl text-ink/60"
        >
          Seven stages every home goes through. Sankalp keeps all of them on one timeline.
        </motion.p>
      </div>

      <div className="relative mx-auto mt-14 flex max-w-6xl flex-col gap-8 lg:mt-20 lg:grid lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        {/* The house: pinned while the stages scroll past */}
        <div className="sticky top-[80px] z-20 h-[34vh] min-h-[220px] lg:top-28 lg:h-[min(68vh,560px)] lg:self-start">
          <BuildStage active={active} />
        </div>

        <div ref={listRef} className="relative pl-12 lg:pl-14">
          {/* Track and its glowing fill */}
          <div className="absolute left-4 top-0 h-full w-px bg-ink/10 lg:left-5" />
          <motion.div
            style={{ height: lineHeight }}
            className="absolute left-4 top-0 w-[2px] -translate-x-[0.5px] bg-gradient-to-b from-gold-300 via-gold-500 to-ember-400 shadow-[0_0_14px_rgba(234,180,36,0.7)] lg:left-5"
          />
          <motion.div aria-hidden="true" style={{ top: lineHeight }} className="absolute left-4 z-10 -translate-x-1/2 -translate-y-1/2 lg:left-5">
            <span className="block h-4 w-4 rounded-full border-2 border-gold-300 bg-gold-500 shadow-[0_0_0_6px_rgba(234,180,36,0.18),0_0_24px_rgba(234,180,36,0.9)]" />
          </motion.div>

          <ol className="flex flex-col gap-6 py-[8vh] lg:gap-8 lg:py-[18vh]">
            {stages.map((stage, i) => {
              const n = String(i + 1).padStart(2, '0')
              const on = i === active
              return (
                <motion.li
                  key={stage.label}
                  data-stage={i}
                  initial={{ opacity: 0, x: 60, rotateY: -25 }}
                  whileInView={{ opacity: 1, x: 0, rotateY: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.8, ease: EASE }}
                  style={{ transformPerspective: 900 }}
                  className="relative"
                >
                  <motion.span
                    animate={{ scale: on ? 1.12 : 1, rotate: on ? -6 : 0 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                    className={`absolute -left-12 top-5 flex h-10 w-10 items-center justify-center rounded-xl border bg-gradient-to-br from-navy-800 to-navy-900 lg:-left-14 lg:h-11 lg:w-11 ${
                      on ? 'border-gold-400 text-gold-300 shadow-[0_0_24px_rgba(234,180,36,0.6)]' : 'border-gold-500/30 text-gold-600 dark:text-gold-400'
                    }`}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                      {stage.icon}
                    </svg>
                  </motion.span>
                  <motion.div animate={{ opacity: on ? 1 : 0.5, scale: on ? 1 : 0.97 }} transition={{ duration: 0.45, ease: EASE }}>
                    <SpotlightCard
                      className={`relative overflow-hidden rounded-2xl border p-5 backdrop-blur-sm transition-colors duration-500 ${
                        on ? 'journey-on border-gold-500/50 bg-navy-900/80' : 'border-ink/10 bg-navy-900/50'
                      }`}
                    >
                      <span aria-hidden="true" className="pointer-events-none absolute -top-3 right-3 font-display text-7xl font-bold text-ink/[0.05]">
                        {n}
                      </span>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold-600 dark:text-gold-400">Stage {n}</p>
                      <h3 className="mt-1 font-display text-lg font-semibold text-ink sm:text-xl">{stage.label}</h3>
                      <p className="mt-1.5 text-sm text-ink/60 sm:text-[15px]">{stage.copy}</p>
                    </SpotlightCard>
                  </motion.div>
                </motion.li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}

export default JourneySection
