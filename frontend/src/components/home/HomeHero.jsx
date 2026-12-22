import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'framer-motion'
import AnimatedIcon from '../dashboard/AnimatedIcon.jsx'
import HouseProgress from './HouseProgress.jsx'
import { CountUp, ProgressRing, usePointerDepth } from './homeFx.jsx'
import { Badge, formatDay } from '../app/ui.jsx'

const EASE = [0.16, 1, 0.3, 1]
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
}

export function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function useMedia(query) {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

/** Sun rising, sun turning, or moon and a star, by the time of day. */
function TimeOfDay() {
  const h = new Date().getHours()
  if (h >= 17 || h < 5) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 text-gold-400" fill="none" aria-hidden="true">
        <path d="M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5Z" fill="currentColor" opacity="0.9" />
        <path d="M18 3.5v3M16.5 5h3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="fx-twinkle" style={{ '--t': '2.4s' }} />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-gold-400" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="4.2" fill="currentColor" />
      <g className="fx-spin-slow" style={{ transformOrigin: '12px 12px' }} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
      </g>
    </svg>
  )
}

function Legend({ className = '' }) {
  return (
    <div className={`home-glass inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full px-3 py-1.5 text-[11.5px] font-medium text-ink/75 ${className}`}>
      <span className="flex items-center gap-1.5">
        <i className="h-2.5 w-2.5 rounded-[3px] bg-[var(--steel)]" />
        Done
      </span>
      <span className="flex items-center gap-1.5">
        <i className="h-2.5 w-2.5 rounded-[3px] border-[1.5px] border-dashed border-[var(--home-a)] bg-[var(--home-a)]/25" />
        Building now
      </span>
      <span className="flex items-center gap-1.5">
        <i className="h-2.5 w-2.5 rounded-[3px] border border-dashed border-ink/40" />
        Still to come
      </span>
    </div>
  )
}

/**
 * The top of the homeowner's dashboard: a greeting over an evening (or
 * sunrise) sky, the house drawn as far as it is built, how much is done,
 * what is being built now, the handover date and the two main actions.
 * Without a project it shows the blueprint and invites them to start.
 */
export default function HomeHero({ firstName, dateLine, project, projectCount = 0, stages, status, daysLeft }) {
  const wide = useMedia('(min-width: 1280px)')
  const now = stages.find((s) => s.status === 'in_progress')
  const stageNo = now ? stages.indexOf(now) + 1 : stages.filter((s) => s.status === 'completed').length
  const finished = project && stages.every((s) => s.status === 'completed')
  const progress = project?.progressPercent ?? 0
  const heroRef = useRef(null)
  usePointerDepth(heroRef)

  return (
    <section ref={heroRef} className="home-hero relative isolate overflow-hidden xl:min-h-[372px]">
      {/* Shooting stars cross the sky now and then (dark theme only). */}
      <span aria-hidden="true" className="home-shoot" style={{ '--sx': '58%', '--sy': '8%', '--sd': '1.5s' }} />
      <span aria-hidden="true" className="home-shoot" style={{ '--sx': '82%', '--sy': '4%', '--sd': '6.5s' }} />
      {wide ? (
        <>
          <HouseProgress stages={stages} viewBox="-640 0 1200 350" preserveAspectRatio="xMaxYMax slice" className="absolute inset-0 h-full w-full" />
          <div aria-hidden="true" className="home-hero-scrim absolute inset-0" />
        </>
      ) : (
        <div className="relative h-[clamp(190px,40vw,300px)]">
          <HouseProgress stages={stages} viewBox="-120 0 800 320" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" />
        </div>
      )}

      <motion.div
        className="relative z-10 p-5 sm:p-7 xl:max-w-[540px] xl:py-8 xl:pr-0"
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } } }}
      >
        <motion.p variants={item} className="home-glass inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12px] font-medium text-ink/80">
          <TimeOfDay />
          {dateLine}
        </motion.p>

        <motion.h1 variants={item} className="mt-4 text-[27px] font-semibold leading-[1.12] tracking-[-0.02em] text-ink sm:text-[34px]">
          <span>{greeting()}</span>
          {firstName && (
            <>
              , <span className="home-name">{firstName}</span>
            </>
          )}
        </motion.h1>

        {project ? (
          <>
            <motion.div variants={item} className="mt-2 flex flex-wrap items-center gap-2 text-[13.5px]">
              <Link to={`/dashboard/projects/${project.id}`} className="font-medium text-ink/85 underline-offset-4 hover:text-ink hover:underline">
                {project.name}
              </Link>
              <Badge tone={status[1]}>{status[0]}</Badge>
              {projectCount > 1 && (
                <Link to="/dashboard/projects" className="text-xs font-medium text-ink/55 hover:text-ink">
                  {projectCount} projects
                </Link>
              )}
            </motion.div>

            <motion.div variants={item} className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
              <div className="flex flex-col items-center">
                <ProgressRing value={progress} size={104} stroke={9} orbit>
                  <span className="text-[26px] font-bold leading-none tracking-tight text-ink">
                    <CountUp value={progress} />
                    <span className="text-[15px] text-ink/55">%</span>
                  </span>
                </ProgressRing>
                <span className="mt-1.5 text-[11.5px] font-medium text-ink/60">Built so far</span>
              </div>

              <dl className="grid min-w-0 gap-3 text-[13px]">
                <div>
                  <dt className="text-[11.5px] font-medium text-ink/55">{finished ? 'Your home' : 'Now building'}</dt>
                  <dd className="mt-0.5 flex items-center gap-2 font-semibold text-ink">
                    <span className="home-pulse tone-gold h-2 w-2 shrink-0 rounded-full bg-gold-400" />
                    {finished ? 'Ready to move in' : now?.label}
                  </dd>
                  {!finished && (
                    <dd className="mt-0.5 text-[12px] text-ink/55">
                      {`Stage ${stageNo} of ${stages.length}`}
                    </dd>
                  )}
                </div>
                {project.expectedCompletion && (
                  <div>
                    <dt className="text-[11.5px] font-medium text-ink/55">Handover</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {formatDay(project.expectedCompletion, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </dd>
                    {daysLeft != null && (
                      <dd className="mt-0.5 text-[12px] text-ink/55">{daysLeft >= 0 ? `${daysLeft} days to go` : `${-daysLeft} days late`}</dd>
                    )}
                  </div>
                )}
              </dl>
            </motion.div>

            <motion.div variants={item} className="mt-6 flex flex-wrap gap-2.5">
              <Link to="/dashboard/progress" className="home-cta ai-host inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold">
                <AnimatedIcon name="camera" className="h-[18px] w-[18px]" />
                Post site update
              </Link>
              <Link
                to="/dashboard/budget"
                className="home-glass ai-host inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium text-ink transition-colors hover:border-gold-500/60"
              >
                <AnimatedIcon name="budget" className="h-[18px] w-[18px] text-gold-400" />
                Add expense
              </Link>
            </motion.div>
          </>
        ) : (
          <>
            <motion.h2 variants={item} className="mt-3 text-[18px] font-semibold tracking-tight text-ink">
              Create a project for your home
            </motion.h2>
            <motion.p variants={item} className="mt-1.5 max-w-md text-[14px] leading-relaxed text-ink/70">
              Add the plot location, budget and dates. Your tasks, expenses, site updates and team all hang off the project.
            </motion.p>
            <motion.div variants={item} className="mt-6">
              <Link to="/dashboard/projects" className="home-cta ai-host inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold">
                <AnimatedIcon name="projects" className="h-[18px] w-[18px]" />
                Create project
              </Link>
            </motion.div>
          </>
        )}

        {!wide && project && <Legend className="mt-6" />}
      </motion.div>

      {wide && project && <Legend className="absolute bottom-4 right-5 z-10" />}
    </section>
  )
}
