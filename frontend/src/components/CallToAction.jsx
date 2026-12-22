import { useRef } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router'
import { ArrowRight, HardHat } from 'lucide-react'
import { BackdropScene } from './fx/ConstructionScene.jsx'
import { Magnetic, SpotlightLayers, useSpotlight } from './fx/interactive.jsx'
import { Fireworks, RevealHeading } from './landing/landingFx.jsx'

const SKY = 'linear-gradient(180deg, var(--sky-1) 0%, var(--sky-2) 45%, var(--sky-3) 78%, var(--sky-4) 100%)'

function CallToAction() {
  const ref = useRef(null)
  const navigate = useNavigate()
  useSpotlight(ref)

  return (
    <section className="relative bg-navy-950 px-5 pb-16 pt-24 sm:px-8 sm:pb-24 sm:pt-32">
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 40, scale: 0.97 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="grain relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-ink/10 shadow-[0_40px_120px_-50px_rgba(234,180,36,0.45)]"
        style={{ background: SKY }}
      >
        <Fireworks className="z-0" />
        <BackdropScene className="opacity-90" craneX={1395} craneScale={0.85} />
        <SpotlightLayers />
        <div className="relative z-10 flex flex-col items-center px-6 pb-48 pt-16 text-center sm:px-12 sm:pb-56 sm:pt-20">
          <span className="text-xs font-semibold uppercase tracking-[0.4em] text-gold-600 dark:text-gold-400">Start today</span>
          <RevealHeading className="mt-4 max-w-2xl font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
            Ready to build your home <span className="text-shimmer">with clarity?</span>
          </RevealHeading>
          <p className="mt-4 max-w-lg text-ink/70">
            Create your project in minutes, invite approved professionals, and watch your home come together, one update at a
            time.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Magnetic>
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-ember-400 px-7 py-3.5 text-sm font-semibold text-charcoal shadow-[0_10px_40px_-8px_rgba(234,180,36,0.7)] sm:text-base"
              >
                Create free account
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </button>
            </Magnetic>
            <Magnetic>
              <button
                type="button"
                onClick={() => navigate('/apply')}
                className="inline-flex items-center gap-2 rounded-full border border-ink/25 bg-navy-950/30 px-6 py-3.5 text-sm font-semibold text-ink backdrop-blur-md transition-colors hover:border-gold-400/70 hover:text-gold-600 dark:hover:text-gold-400 sm:text-base"
              >
                <HardHat className="h-4 w-4" />
                Apply as a professional
              </button>
            </Magnetic>
          </div>
        </div>
      </motion.div>
    </section>
  )
}

export default CallToAction
