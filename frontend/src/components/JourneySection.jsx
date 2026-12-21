import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
import { SpotlightCard } from './fx/interactive.jsx'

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

function JourneySection() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.75', 'end 0.45'],
  })
  const lineHeight = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])

  return (
    <section id="journey" ref={ref} className="relative scroll-mt-20 overflow-hidden bg-navy-950 px-5 py-28 sm:px-8 sm:py-36">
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
        <motion.span
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.6 }}
          className="text-xs font-semibold uppercase tracking-[0.4em] text-gold-600 dark:text-gold-400"
        >
          The Sankalp Journey
        </motion.span>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="mt-4 font-display text-3xl font-semibold text-ink sm:text-5xl"
        >
          One connected path, <span className="text-shimmer">from idea to home</span>
        </motion.h2>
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

      <div className="relative mx-auto mt-20 max-w-4xl">
        {/* Track */}
        <div className="absolute left-6 top-0 h-full w-px bg-ink/10 sm:left-1/2 sm:-translate-x-1/2" />
        {/* Progress fill */}
        <motion.div
          style={{ height: lineHeight }}
          className="absolute left-6 top-0 w-[2px] -translate-x-[0.5px] bg-gradient-to-b from-gold-300 via-gold-500 to-ember-400 shadow-[0_0_14px_rgba(234,180,36,0.7)] sm:left-1/2 sm:-translate-x-1/2"
        />
        {/* Glowing marker riding the head of the line */}
        <motion.div
          aria-hidden="true"
          style={{ top: lineHeight }}
          className="absolute left-6 z-10 -translate-x-1/2 -translate-y-1/2 sm:left-1/2"
        >
          <span className="block h-4 w-4 rounded-full border-2 border-gold-300 bg-gold-500 shadow-[0_0_0_6px_rgba(234,180,36,0.18),0_0_24px_rgba(234,180,36,0.9)]" />
        </motion.div>

        <ol className="flex flex-col gap-10 sm:gap-6">
          {stages.map((stage, i) => {
            const alignRight = i % 2 === 1
            const n = String(i + 1).padStart(2, '0')
            return (
              <motion.li
                key={stage.label}
                initial={{ opacity: 0, y: 40, x: alignRight ? 30 : -30 }}
                whileInView={{ opacity: 1, y: 0, x: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className={`relative flex items-center gap-5 pl-16 sm:w-1/2 sm:pl-0 ${
                  alignRight ? 'sm:ml-auto sm:flex-row sm:pl-8' : 'sm:mr-auto sm:flex-row-reverse sm:pr-8'
                }`}
              >
                <motion.span
                  initial={{ scale: 0.6, opacity: 0 }}
                  whileInView={{ scale: 1, opacity: 1 }}
                  viewport={{ once: true, amount: 0.8 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.15 }}
                  className="absolute left-0 top-1/2 flex h-12 w-12 shrink-0 -translate-y-1/2 items-center justify-center rounded-2xl border border-gold-500/40 bg-gradient-to-br from-navy-800 to-navy-900 text-gold-600 shadow-[0_8px_30px_-10px_rgba(234,180,36,0.55)] dark:text-gold-400 sm:static sm:translate-y-0"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    {stage.icon}
                  </svg>
                </motion.span>
                <SpotlightCard
                  className={`flex-1 overflow-hidden rounded-2xl border border-ink/10 bg-navy-900/60 p-5 backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1 ${
                    alignRight ? 'sm:text-left' : 'sm:text-right'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-3 font-display text-7xl font-bold text-ink/[0.05] ${alignRight ? 'right-3' : 'right-3 sm:left-3 sm:right-auto'}`}
                  >
                    {n}
                  </span>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold-600 dark:text-gold-400">Stage {n}</p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-ink sm:text-xl">{stage.label}</h3>
                  <p className="mt-1.5 text-sm text-ink/60 sm:text-[15px]">{stage.copy}</p>
                </SpotlightCard>
              </motion.li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

export default JourneySection
