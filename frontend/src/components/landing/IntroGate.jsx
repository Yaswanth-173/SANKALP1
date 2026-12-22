import { createContext, useContext, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const KEY = 'sankalp_intro_seen'
const EASE = [0.76, 0, 0.24, 1]
/** Seconds the page's own entrance waits while the gate is opening. */
export const INTRO_DELAY = 1.55

/** Extra delay for the hero's entrance: INTRO_DELAY when the gate plays, else 0. */
export const IntroDelay = createContext(0)
export const useIntroDelay = () => useContext(IntroDelay)

// This page load's mark, so asking twice while starting up gives the same answer.
const LOAD = Math.random().toString(36).slice(2)

/** Plays once per browser session, never for people who ask for reduced motion. */
export function shouldPlayIntro() {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    const seen = sessionStorage.getItem(KEY)
    if (seen && seen !== LOAD) return false
    sessionStorage.setItem(KEY, LOAD)
    return true
  } catch {
    return false
  }
}

function markSeen() {
  try {
    sessionStorage.setItem(KEY, 'done')
  } catch {
    /* private mode: the gate may play again next time */
  }
}

/** One half of the site gate: blueprint grid, a hazard-striped edge and a handle. */
function Door({ side }) {
  const left = side === 'left'
  return (
    <motion.div
      initial={{ x: 0 }}
      animate={{ x: left ? '-102%' : '102%' }}
      transition={{ duration: 0.95, delay: 1.25, ease: EASE }}
      className={`intro-door absolute inset-y-0 ${left ? 'left-0' : 'right-0'} w-1/2`}
    >
      <span className={`intro-door-edge absolute inset-y-0 ${left ? 'right-0' : 'left-0'} w-3`} />
    </motion.div>
  )
}

/**
 * The first thing a visitor sees: the Sankalp logo is revealed on a dark
 * blueprint, a gold line fills under it, then the two halves of a site gate
 * slide apart onto the page. Click anywhere to skip.
 */
export default function IntroGate({ onDone }) {
  const [open, setOpen] = useState(true)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = setTimeout(() => setOpen(false), 2250)
    return () => {
      clearTimeout(t)
      document.body.style.overflow = prev
    }
  }, [])

  return (
    <AnimatePresence
      onExitComplete={() => {
        markSeen()
        onDone()
      }}
    >
      {open && (
        <motion.div
          key="gate"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[100] overflow-hidden"
          aria-hidden="true"
        >
          <Door side="left" />
          <Door side="right" />

          <motion.div
            initial={{ opacity: 1, scale: 1 }}
            animate={{ opacity: 0, scale: 1.35 }}
            transition={{ duration: 0.7, delay: 1.2, ease: EASE }}
            className="absolute inset-0 z-10 flex flex-col items-center justify-center"
          >
            {/* blueprint house lines drawing around the logo */}
            <svg viewBox="0 0 320 220" className="intro-lines absolute h-[260px] w-[380px] sm:h-[340px] sm:w-[500px]" fill="none">
              <path pathLength="1" d="M20 200 H300 M48 200 V96 M272 200 V96 M30 104 L160 20 L290 104" />
              <path pathLength="1" className="intro-lines-2" d="M10 212 H310 M40 212 v-8 M280 212 v-8" />
            </svg>
            <div className="intro-plate relative flex flex-col items-center rounded-3xl px-8 py-6 sm:px-10">
            <motion.img
              src="/sankalp-logo.png"
              alt=""
              draggable={false}
              initial={{ clipPath: 'inset(0 100% 0 0)', filter: 'drop-shadow(0 0 0 rgba(246,196,83,0))' }}
              animate={{ clipPath: 'inset(0 0% 0 0)', filter: 'drop-shadow(0 0 28px rgba(246,196,83,0.55))' }}
              transition={{ duration: 0.85, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="relative h-20 w-auto object-contain sm:h-24"
            />
            <div className="relative mt-7 h-[3px] w-56 overflow-hidden rounded-full bg-white/10 sm:w-72">
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1, delay: 0.2, ease: [0.65, 0, 0.35, 1] }}
                className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-gold-300 via-gold-500 to-ember-400 shadow-[0_0_16px_rgba(246,196,83,0.9)]"
              />
            </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
