import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
import { useNavigate } from 'react-router'
import { ArrowRight, BadgeCheck, ChartLine, HardHat } from 'lucide-react'
import { HeroSceneDesktop, HeroSceneMobile, usePointerParallax } from './fx/ConstructionScene.jsx'
import { Magnetic, SpotlightLayers, useSpotlight } from './fx/interactive.jsx'
import EmberField from './fx/EmberField.jsx'
import { RotatingLines } from './landing/landingFx.jsx'
import { useIntroDelay } from './landing/IntroGate.jsx'

const title = 'SANKALP'
const ease = [0.16, 1, 0.3, 1]

const container = (d) => ({
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.35 + d } },
})
const letter = {
  hidden: { y: 70, opacity: 0, rotateX: -70 },
  show: { y: 0, opacity: 1, rotateX: 0, transition: { duration: 1, ease } },
}

// True things Sankalp does, taking turns under the title.
const PROMISES = [
  'Plan your home in one place.',
  'Hire admin-approved professionals.',
  'Compare material prices before you buy.',
  'Track every rupee you spend.',
  'Follow every day of progress.',
]

const highlights = [
  { icon: HardHat, text: 'Supervisors & contractors approved by the admin' },
  { icon: ChartLine, text: 'Progress, budgets and materials in one place' },
  { icon: BadgeCheck, text: 'Free for homeowners' },
]

const SKY = 'linear-gradient(180deg, var(--sky-1) 0%, var(--sky-2) 42%, var(--sky-3) 74%, var(--sky-4) 94%)'

function Hero() {
  const ref = useRef(null)
  const navigate = useNavigate()
  useSpotlight(ref)
  const { px, py } = usePointerParallax(ref)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const sceneY = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '45%'])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.65], [1, 0])
  const sceneScale = useTransform(scrollYProgress, [0, 1], [1, 1.14])
  const d = useIntroDelay()

  return (
    <section
      ref={ref}
      className="grain relative w-full overflow-hidden lg:h-[100svh] lg:min-h-[700px]"
      style={{ background: SKY }}
    >
      {/* Scene (desktop: full-bleed background) */}
      <motion.div style={{ y: sceneY, scale: sceneScale }} className="absolute inset-0 origin-bottom">
        <HeroSceneDesktop px={px} py={py} buildDelay={0.6 + d} />
      </motion.div>

      {/* Two searchlights sweeping the night sky from the city */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 2, delay: 0.9 + d }}
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <span className="searchlight left-[34%]" />
        <span className="searchlight searchlight-b left-[71%]" />
      </motion.div>

      {/* Sparks rising over the site; they part around the mouse */}
      <EmberField contained count={64} className="z-[1]" />

      {/* Soft shade behind the text so the skyline never fights with it */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 hidden w-[62%] bg-gradient-to-r from-navy-950/85 via-navy-950/45 to-transparent lg:block"
      />

      {/* Blueprint grid that lights up around the pointer */}
      <SpotlightLayers />

      {/* Content */}
      <div className="relative z-10 mx-auto flex max-w-7xl flex-col items-center px-6 pt-32 text-center sm:px-8 lg:h-full lg:items-start lg:justify-center lg:pt-10 lg:text-left">
        <motion.div style={{ y: contentY, opacity: contentOpacity }} className="flex max-w-xl flex-col items-center lg:items-start">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 + d }}
            className="inline-flex items-center gap-2.5 rounded-full border border-gold-500/30 bg-navy-950/30 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.35em] text-gold-600 backdrop-blur-md dark:text-gold-400 sm:text-[11px]"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-gold-400" />
            </span>
            Build smarter · Live better
          </motion.span>

          <motion.h1
            variants={container(d)}
            initial="hidden"
            animate="show"
            style={{ perspective: 800 }}
            className="mt-6 flex font-display text-[4.2rem] font-bold leading-none tracking-tight sm:text-8xl xl:text-[8.5rem]"
            aria-label={title}
          >
            {title.split('').map((char, i) => (
              <motion.span
                key={i}
                variants={letter}
                whileHover={{ y: -16, rotateZ: i % 2 ? 7 : -7, scale: 1.08, transition: { type: 'spring', stiffness: 420, damping: 11 } }}
                aria-hidden="true"
                className="text-shimmer inline-block pb-2 drop-shadow-[0_6px_30px_rgba(234,180,36,0.25)]"
                style={{ animationDelay: `${-i * 0.22}s`, transformOrigin: '50% 100%' }}
              >
                {char}
              </motion.span>
            ))}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.05 + d, ease }}
            className="mt-5 font-display text-xl font-medium text-ink sm:text-2xl"
          >
            Your complete digital construction ecosystem
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.15 + d, ease }}
            className="mt-3 flex items-center gap-2.5"
          >
            <span aria-hidden="true" className="hero-caret h-6 w-[3px] rounded-full bg-gradient-to-b from-gold-300 to-ember-400" />
            <RotatingLines lines={PROMISES} delay={1.6 + d} className="h-7 text-[17px] font-semibold text-gold-600 dark:text-gold-300 sm:h-8 sm:text-lg" />
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.2 + d, ease }}
            className="mt-4 max-w-md text-balance text-sm leading-relaxed text-ink/70 sm:text-base"
          >
            Plan the build, hire approved supervisors and contractors, compare material prices and follow every
            day of progress, all from one place.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.4 + d, ease }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3 lg:justify-start"
          >
            <Magnetic>
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-ember-400 px-7 py-3.5 text-sm font-semibold tracking-wide text-charcoal shadow-[0_10px_40px_-8px_rgba(234,180,36,0.7)] transition-shadow duration-500 hover:shadow-[0_14px_60px_-6px_rgba(249,115,22,0.75)] sm:text-base"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-0 group-hover:animate-[shine_1.1s_ease-in-out] group-hover:opacity-100"
                />
                <span className="relative">Get started free</span>
                <ArrowRight className="relative h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </button>
            </Magnetic>
            <Magnetic>
              <button
                type="button"
                onClick={() => navigate('/apply')}
                className="inline-flex items-center gap-2 rounded-full border border-ink/20 bg-navy-950/20 px-6 py-3.5 text-sm font-semibold text-ink backdrop-blur-md transition-colors duration-300 hover:border-gold-400/70 hover:text-gold-400 sm:text-base"
              >
                <HardHat className="h-4 w-4" />
                I&apos;m a professional
              </button>
            </Magnetic>
          </motion.div>

          <motion.ul
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 1.7 + d } } }}
            className="mt-9 hidden flex-col gap-2.5 text-sm text-ink/70 lg:flex"
          >
            {highlights.map(({ icon: Icon, text }) => (
              <motion.li
                key={text}
                variants={{ hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0, transition: { duration: 0.6, ease } } }}
                className="flex items-center gap-2.5"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-gold-500/25 bg-gold-500/10 text-gold-600 dark:text-gold-400">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                {text}
              </motion.li>
            ))}
          </motion.ul>
        </motion.div>
      </div>

      {/* Scene (phones and tablets: below the text) */}
      <div className="relative -mt-2 sm:mt-4">
        <HeroSceneMobile buildDelay={0.9 + d} />
      </div>

      {/* Blend the ground into the next section */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-navy-950" />

      {/* Scroll cue */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 2.2 + d }}
        className="absolute bottom-7 left-1/2 z-10 hidden -translate-x-1/2 lg:block"
        aria-hidden="true"
      >
        <div className="flex h-9 w-6 items-start justify-center rounded-full border border-ink/30 p-1.5">
          <motion.span
            animate={{ y: [0, 12, 0], opacity: [1, 0.3, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="h-1.5 w-1.5 rounded-full bg-gold-400"
          />
        </div>
      </motion.div>
    </section>
  )
}

export default Hero
