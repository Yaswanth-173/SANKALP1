import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import AnimatedIcon from '../dashboard/AnimatedIcon.jsx'
import { cx } from '../app/ui.jsx'

const EASE = [0.16, 1, 0.3, 1]
const HIDDEN_KEY = 'sankalp_hidden_tips'

function readHidden() {
  try {
    return new Set(JSON.parse(localStorage.getItem(HIDDEN_KEY) || '[]'))
  } catch {
    return new Set()
  }
}

/** Remembers, per page, whether the homeowner closed the tips. */
function useTipsOpen(key) {
  const [hidden, setHidden] = useState(readHidden)
  const open = !hidden.has(key)
  const setOpen = (next) => {
    const copy = new Set(hidden)
    if (next) copy.delete(key)
    else copy.add(key)
    setHidden(copy)
    try {
      localStorage.setItem(HIDDEN_KEY, JSON.stringify([...copy]))
    } catch {
      // private mode: the choice just isn't remembered
    }
  }
  return [open, setOpen]
}

function BulbIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" />
    </svg>
  )
}

/**
 * The homeowner version of a page heading: the page's own animated icon and
 * colour, the title with a growing underline, and three "how this page
 * works" steps that can be hidden (remembered per page).
 */
export default function HomePageHeader({ page, title, subtitle, actions, tipsKey }) {
  const reduce = useReducedMotion()
  const [tipsOpen, setTipsOpen] = useTipsOpen(tipsKey)
  const steps = page.steps || []

  return (
    <div className={cx('home-head relative pb-6 pt-6 sm:pt-8', page.tone)}>
      <span aria-hidden="true" className="home-head-glow" />
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-center gap-4">
          <motion.span
            initial={reduce ? false : { scale: 0.4, rotate: -18, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.05 }}
            className="ai-host home-head-badge relative hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl sm:flex"
          >
            <span aria-hidden="true" className="home-head-orbit" />
            <AnimatedIcon name={page.icon} loop className="h-7 w-7" />
          </motion.span>
          <div className="min-w-0">
            <motion.h1
              initial={reduce ? false : { opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, ease: EASE, delay: 0.1 }}
              className="text-[22px] font-semibold leading-tight tracking-[-0.015em] text-ink sm:text-[28px]"
            >
              {title}
            </motion.h1>
            <motion.span
              aria-hidden="true"
              initial={reduce ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.8, ease: EASE, delay: 0.3 }}
              className="home-head-line mt-2 block h-[3px] w-16 origin-left rounded-full"
            />
            {subtitle && (
              <motion.p
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE, delay: 0.22 }}
                className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-ink/60"
              >
                {subtitle}
              </motion.p>
            )}
          </div>
        </div>
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE, delay: 0.28 }}
          className="flex flex-wrap items-center gap-2"
        >
          {steps.length > 0 && !tipsOpen && (
            <button type="button" onClick={() => setTipsOpen(true)} className="home-tip-chip inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium">
              <BulbIcon className="h-4 w-4" />
              How it works
            </button>
          )}
          {actions}
        </motion.div>
      </div>

      <AnimatePresence initial={false}>
        {steps.length > 0 && tipsOpen && (
          <motion.section
            aria-label="How this page works"
            initial={reduce ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="home-tips mt-5 rounded-2xl p-3 sm:p-4">
              <div className="mb-2.5 flex items-center justify-between gap-3 px-1">
                <p className="flex items-center gap-2 text-[12.5px] font-semibold text-ink/80">
                  <BulbIcon className="home-tone-text h-4 w-4 home-float" />
                  How this page works
                </p>
                <button type="button" onClick={() => setTipsOpen(false)} className="rounded-md px-2 py-1 text-[12px] font-medium text-ink/50 transition-colors hover:bg-ink/[0.06] hover:text-ink">
                  Hide tips
                </button>
              </div>
              <ol className="grid gap-1.5 sm:grid-cols-3 sm:gap-2">
                {steps.map((step, i) => (
                  <motion.li
                    key={step}
                    initial={reduce ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: EASE, delay: 0.35 + i * 0.12 }}
                    className="home-step relative flex items-center gap-3 rounded-xl px-3 py-2 sm:items-start sm:py-3"
                  >
                    <span className="home-step-no tnum flex h-6 w-6 shrink-0 sm:h-7 sm:w-7 items-center justify-center rounded-full text-[12.5px] font-bold" style={{ '--d': `${i * 0.9}s` }}>
                      {i + 1}
                    </span>
                    <span className="text-[13px] leading-snug text-ink/80 sm:pt-0.5">{step}</span>
                    {i < steps.length - 1 && <span aria-hidden="true" className="home-step-link hidden sm:block" />}
                  </motion.li>
                ))}
              </ol>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  )
}
