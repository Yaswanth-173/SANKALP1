import { motion } from 'framer-motion'
import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import AuthShowcase from './auth/AuthShowcase.jsx'
import ThemeToggle from './ThemeToggle.jsx'

const EASE = [0.16, 1, 0.3, 1]

// The form's parts arrive one after another, each rising a little.
const stack = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.12 } } }
const rise = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: EASE } },
}

/**
 * Sign-in, sign-up, password reset and partner application share this
 * layout: real construction photos on one side (a header on phones) and
 * the form on the other. `wide` gives longer forms more room.
 */
function AuthLayout({ eyebrow, title, subtitle, children, footer, wide = false }) {
  return (
    <div className="flex min-h-svh w-full bg-navy-950">
      <aside className={`sticky top-0 hidden h-svh shrink-0 lg:block ${wide ? 'w-[38%]' : 'w-[48%]'} max-w-[820px]`}>
        <AuthShowcase />
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="lg:hidden">
          <AuthShowcase compact />
        </div>

        {/* Two soft lights drifting slowly behind the form. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="auth-glow auth-glow-a" />
          <div className="auth-glow auth-glow-b" />
        </div>

        <div className="relative z-10 -mt-6 flex flex-1 flex-col rounded-t-[28px] bg-navy-950 lg:mt-0 lg:rounded-none lg:bg-transparent">
          <div className="flex items-center justify-between px-5 pt-5 sm:px-8 lg:px-12 lg:pt-8">
            <Link
              to="/"
              className="group inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-ink/55 transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
              Back to home
            </Link>
            <ThemeToggle variant="app" />
          </div>

          <main className="flex flex-1 items-center justify-center px-5 pb-10 pt-4 sm:px-8 lg:px-12 lg:pb-16">
            <motion.div
              variants={stack}
              initial="hidden"
              animate="show"
              className={`w-full ${wide ? 'max-w-2xl' : 'max-w-[440px]'}`}
            >
              <motion.div variants={rise}>
                {eyebrow && (
                  <span className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-400/90">{eyebrow}</span>
                )}
                <h1 className="mt-2 font-display text-[1.75rem] font-semibold leading-tight text-ink sm:text-[2rem]">{title}</h1>
                {subtitle && <p className="mt-2 text-[14.5px] leading-relaxed text-ink/60">{subtitle}</p>}
              </motion.div>

              <motion.div variants={rise} className="mt-7">
                {children}
              </motion.div>

              {footer && (
                <motion.div variants={rise} className="mt-7 text-center text-sm text-ink/55">
                  {footer}
                </motion.div>
              )}
              <motion.p variants={rise} className="mt-5 text-center text-xs text-ink/35">
                <Link to="/privacy" className="hover:text-gold-400">
                  Privacy policy
                </Link>
              </motion.p>
            </motion.div>
          </main>
        </div>
      </div>
    </div>
  )
}

export default AuthLayout
