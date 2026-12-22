import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import RoleStage from './auth/RoleStage.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import EmberField from './fx/EmberField.jsx'
import { SpotlightLayers, useSpotlight } from './fx/interactive.jsx'
import { usePointerParallax } from './fx/ConstructionScene.jsx'
import { PORTALS } from '../utils/partners.js'

const EASE = [0.16, 1, 0.3, 1]
const AUTO_MS = 7000

// The form's parts arrive one after another, each rising a little.
const stack = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } } }
const rise = {
  hidden: { opacity: 0, y: 22, filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.7, ease: EASE } },
}

/**
 * Sign-in, sign-up, password reset and partner application share this
 * layout: the moving construction scene on one side (a header on phones) and
 * the form in a glowing card on the other.
 *
 * - `role`: the kind of account the form is for; scene and form take its colour.
 * - `stageRole`: only the scene follows it (the form stays gold).
 * - With neither, the scene cycles through all four kinds of account.
 * - `onRoleChange`: picking a dot under the scene changes the account.
 * - `burst` = { x, y, id }: sparks fly from that point (account changed).
 */
function AuthLayout({ eyebrow, title, subtitle, children, footer, wide = false, role, stageRole, onRoleChange, burst }) {
  const reduce = useReducedMotion()
  const rootRef = useRef(null)
  const formSideRef = useRef(null)
  const cardRef = useRef(null)
  const { px, py } = usePointerParallax(rootRef)
  useSpotlight(formSideRef)

  // Without a chosen account, show each kind in turn.
  const fixed = role ?? stageRole
  const [auto, setAuto] = useState(0)
  useEffect(() => {
    if (fixed || reduce) return undefined
    const timer = setTimeout(() => setAuto((i) => (i + 1) % PORTALS.length), AUTO_MS)
    return () => clearTimeout(timer)
  }, [auto, fixed, reduce])
  const sceneRole = fixed ?? PORTALS[auto].key
  const formRole = role ?? 'homeowner'
  const pick = onRoleChange ?? ((key) => setAuto(Math.max(0, PORTALS.findIndex((p) => p.key === key))))

  // A soft light in the card follows the pointer.
  const onCardMove = (e) => {
    const el = cardRef.current
    if (!el || e.pointerType !== 'mouse') return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--gx', `${e.clientX - r.left}px`)
    el.style.setProperty('--gy', `${e.clientY - r.top}px`)
  }

  return (
    <div ref={rootRef} data-role={formRole} className="role-theme relative flex min-h-svh w-full bg-navy-950">
      <aside className={`sticky top-0 z-[1] hidden h-svh shrink-0 lg:block ${wide ? 'w-[40%]' : 'w-[50%]'} max-w-[880px]`}>
        <RoleStage role={sceneRole} px={px} py={py} onPick={pick} />
      </aside>

      <div ref={formSideRef} className="relative flex min-w-0 flex-1 flex-col">
        <div className="lg:hidden">
          <RoleStage compact role={sceneRole} onPick={pick} />
        </div>

        {/* Lights drifting behind the form and a blueprint grid lit around the pointer. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="role-glow role-glow-a" />
          <div className="role-glow role-glow-b" />
          <SpotlightLayers />
        </div>

        <div className="relative z-10 -mt-6 flex flex-1 flex-col rounded-t-[28px] bg-navy-950 lg:mt-0 lg:rounded-none lg:bg-transparent">
          <div className="flex items-center justify-between px-5 pt-5 sm:px-8 lg:px-12 lg:pt-8">
            <Link
              to="/"
              className="group inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-ink/55 transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" />
              Back to home
            </Link>
            <ThemeToggle variant="app" />
          </div>

          <main className="flex flex-1 items-center justify-center px-4 pb-10 pt-4 sm:px-8 lg:px-12 lg:pb-14">
            <motion.div
              ref={cardRef}
              onPointerMove={onCardMove}
              variants={stack}
              initial="hidden"
              animate="show"
              className={`role-edge w-full rounded-[28px] border border-ink/10 bg-navy-900/55 p-5 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:p-8 ${
                wide ? 'max-w-2xl' : 'max-w-[480px]'
              }`}
            >
              <motion.div variants={rise}>
                {eyebrow && (
                  <span className="text-xs font-semibold uppercase tracking-[0.3em]" style={{ color: 'var(--role-ink)' }}>
                    {eyebrow}
                  </span>
                )}
                <h1 className="mt-1 font-display text-[1.75rem] font-semibold leading-tight text-ink sm:text-[2rem]">{title}</h1>
                {subtitle && <div className="mt-2 text-[14.5px] leading-relaxed text-ink/60">{subtitle}</div>}
              </motion.div>

              <motion.div variants={rise} className="role-form mt-6">
                {children}
              </motion.div>

              {footer && (
                <motion.div variants={rise} className="mt-6 text-center text-sm text-ink/55">
                  {footer}
                </motion.div>
              )}
              <motion.p variants={rise} className="mt-4 text-center text-xs text-ink/35">
                <Link to="/privacy" className="transition-colors hover:text-[color:var(--role-ink)]">
                  Privacy policy
                </Link>
              </motion.p>
            </motion.div>
          </main>
        </div>
      </div>

      <EmberField burst={burst} className="z-[5]" />
    </div>
  )
}

export default AuthLayout
