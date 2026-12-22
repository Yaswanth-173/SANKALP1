import { useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import AnimatedIcon from '../dashboard/AnimatedIcon.jsx'
import { ProgressRing } from './homeFx.jsx'

const EASE = [0.16, 1, 0.3, 1]
const HIDDEN_KEY = 'sankalp_getting_started_hidden'

/**
 * The five things that set up a build in Sankalp, ticked off from the
 * homeowner's real data. The first one not done is "next" and gets a button.
 * Disappears once everything is done, or when the homeowner hides it.
 *
 * steps: [{ key, icon, title, hint, to, cta, done }]
 */
export default function GettingStarted({ steps }) {
  const reduce = useReducedMotion()
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(HIDDEN_KEY) === '1'
    } catch {
      return false
    }
  })
  const doneCount = steps.filter((s) => s.done).length
  const nextIndex = steps.findIndex((s) => !s.done)
  if (nextIndex === -1) return null

  const hide = () => {
    setHidden(true)
    try {
      localStorage.setItem(HIDDEN_KEY, '1')
    } catch {
      // not remembered in private mode
    }
  }

  return (
    <AnimatePresence initial={false}>
      {!hidden && (
        <motion.section
          aria-label="Getting started"
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, height: 0, marginTop: 0 }}
          transition={{ duration: 0.55, ease: EASE, delay: 0.1 }}
          className="home-start relative overflow-hidden rounded-2xl p-4 sm:p-5"
        >
          <span aria-hidden="true" className="home-start-glow" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <ProgressRing value={(doneCount / steps.length) * 100} size={52} stroke={5}>
                <span className="tnum text-[12.5px] font-bold text-ink">
                  {doneCount}/{steps.length}
                </span>
              </ProgressRing>
              <div>
                <h2 className="text-[15px] font-semibold text-ink">Getting started</h2>
                <p className="mt-0.5 text-[12.5px] text-ink/55">Five steps to run your build from Sankalp. Your next step is lit up.</p>
              </div>
            </div>
            <button type="button" onClick={hide} className="rounded-md px-2 py-1 text-[12px] font-medium text-ink/50 transition-colors hover:bg-ink/[0.06] hover:text-ink">
              Hide
            </button>
          </div>

          <ol className="relative mt-5 grid gap-3 sm:grid-cols-5 sm:gap-2">
            {steps.map((step, i) => {
              const state = step.done ? 'done' : i === nextIndex ? 'next' : 'later'
              return (
                <motion.li
                  key={step.key}
                  initial={reduce ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: EASE, delay: 0.25 + i * 0.09 }}
                  className={`home-start-step relative flex gap-3 rounded-xl p-3 sm:flex-col sm:items-center sm:text-center is-${state}`}
                >
                  {i < steps.length - 1 && (
                    <span aria-hidden="true" className="home-start-link hidden sm:block">
                      <motion.span
                        initial={reduce ? false : { scaleX: 0 }}
                        animate={{ scaleX: step.done ? 1 : 0 }}
                        transition={{ duration: 0.7, ease: EASE, delay: 0.5 + i * 0.12 }}
                        className="block h-full origin-left rounded-full"
                      />
                    </span>
                  )}
                  <span className="ai-host home-start-node relative z-[1] flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                    {state === 'done' ? (
                      <motion.span
                        initial={reduce ? false : { scale: 0, rotate: -40 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 15, delay: 0.35 + i * 0.09 }}
                        className="flex"
                      >
                        <AnimatedIcon name="check" className="h-5 w-5" />
                      </motion.span>
                    ) : (
                      <AnimatedIcon name={step.icon} loop={state === 'next'} className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className={`text-[13px] font-semibold ${state === 'later' ? 'text-ink/60' : 'text-ink'}`}>{step.title}</p>
                    <p className="mt-0.5 text-[12px] leading-snug text-ink/50">{state === 'done' ? 'Done' : step.hint}</p>
                    {state === 'next' && (
                      <Link to={step.to} className="home-cta mt-2.5 inline-flex h-8 items-center rounded-lg px-3 text-[12.5px] font-semibold">
                        {step.cta}
                      </Link>
                    )}
                  </div>
                </motion.li>
              )
            })}
          </ol>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
