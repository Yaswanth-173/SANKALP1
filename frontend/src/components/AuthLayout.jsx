import { useRef } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router'
import Logo from './Logo.jsx'
import { BackdropScene } from './fx/ConstructionScene.jsx'
import { SpotlightLayers, useSpotlight } from './fx/interactive.jsx'

const SKY = 'linear-gradient(180deg, var(--sky-1) 0%, var(--sky-2) 45%, var(--sky-3) 80%, var(--sky-4) 100%)'

// `wide`: a roomier card for longer forms (the partner application).
function AuthLayout({ eyebrow, title, subtitle, children, footer, wide = false }) {
  const ref = useRef(null)
  useSpotlight(ref)
  return (
    <div
      ref={ref}
      className="grain relative flex min-h-screen w-full items-center justify-center overflow-hidden px-5 py-16"
      style={{ background: SKY }}
    >
      {/* The same city and crane as the home page, quieter */}
      <BackdropScene fixed className="opacity-70" />
      <SpotlightLayers />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/4 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-500/10 blur-[120px]"
      />

      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className={`fx-edge relative z-10 w-full ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-3xl border border-ink/10 bg-navy-950/70 p-8 shadow-[0_40px_100px_-30px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:p-10`}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="flex justify-center"
        >
          <Link to="/" aria-label="Sankalp home">
            <Logo className="h-14 w-auto" />
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.28 }}
          className="mt-7 text-center"
        >
          {eyebrow && (
            <span className="text-xs font-medium uppercase tracking-[0.35em] text-gold-400/90">
              {eyebrow}
            </span>
          )}
          <h1 className="mt-3 font-display text-2xl font-semibold text-ink sm:text-[1.75rem]">
            {title}
          </h1>
          {subtitle && <p className="mt-2 text-sm text-ink/60">{subtitle}</p>}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-8"
        >
          {children}
        </motion.div>

        {footer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.55 }}
            className="mt-7 text-center text-sm text-ink/50"
          >
            {footer}
          </motion.div>
        )}
        <p className="mt-5 text-center text-xs text-ink/35">
          <Link to="/privacy" className="hover:text-gold-400">Privacy policy</Link>
        </p>
      </motion.div>
    </div>
  )
}

export default AuthLayout
