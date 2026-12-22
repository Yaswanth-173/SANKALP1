import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import {
  BadgeCheck,
  Boxes,
  Camera,
  ClipboardCheck,
  Hammer,
  HardHat,
  House,
  ImageUp,
  MapPin,
  MessageSquare,
  Package,
  Store,
  Tag,
  Wallet,
} from 'lucide-react'
import Logo from '../Logo.jsx'
import { Skyline, Stars, makeSkyline, makeStars } from '../fx/ConstructionScene.jsx'
import { ROLE_SCENES } from './RoleScenes.jsx'
import { PORTALS } from '../../utils/partners.js'

const EASE = [0.16, 1, 0.3, 1]
const SKY = 'linear-gradient(180deg, var(--sky-1) 0%, var(--sky-2) 40%, var(--sky-3) 72%, var(--sky-4) 100%)'

// What each kind of account does on Sankalp. Feature names only - no figures.
export const ROLE_COPY = {
  homeowner: {
    icon: House,
    kicker: 'For homeowners',
    title: 'Watch your home rise, floor by floor.',
    text: 'Site photos, budgets and approved professionals for your build, all in one place.',
    cards: [
      { icon: Camera, title: 'Site photos', sub: 'From your site, every day', mini: 'ping' },
      { icon: Wallet, title: 'Budget & expenses', sub: 'Every payment recorded', mini: 'bar' },
      { icon: BadgeCheck, title: 'Approved professionals', sub: 'Checked by the Sankalp admin', mini: 'dots' },
    ],
  },
  supervisor: {
    icon: HardHat,
    kicker: 'For supervisors',
    title: 'Every site you run, in one view.',
    text: 'Assign tasks, post progress and keep homeowners up to date.',
    cards: [
      { icon: ClipboardCheck, title: 'Tasks assigned', sub: 'Contractors see them at once', mini: 'dots' },
      { icon: ImageUp, title: 'Progress posted', sub: 'Homeowners see it right away', mini: 'bar' },
      { icon: MapPin, title: 'All your sites', sub: 'One list, every project', mini: 'ping' },
    ],
  },
  contractor: {
    icon: Hammer,
    kicker: 'For contractors',
    title: 'Show your work, one task at a time.',
    text: 'See your tasks, share site photos and keep the supervisor in the loop.',
    cards: [
      { icon: ClipboardCheck, title: "Today's tasks", sub: 'Tick them off as you go', mini: 'dots' },
      { icon: Camera, title: 'Work photos', sub: 'Shared from the site', mini: 'bar' },
      { icon: MessageSquare, title: 'Supervisor updates', sub: 'Stay in the loop', mini: 'ping' },
    ],
  },
  supplier: {
    icon: Store,
    kicker: 'For material suppliers',
    title: 'Put your shop in front of new builds.',
    text: 'List your materials, set your prices and receive orders from homeowners.',
    cards: [
      { icon: Package, title: 'Order requests', sub: 'Straight from homeowners', mini: 'ping' },
      { icon: Tag, title: 'Your own prices', sub: 'Change them any time', mini: 'bar' },
      { icon: Boxes, title: 'Stock at a glance', sub: 'Show what you have', mini: 'dots' },
    ],
  },
}

const STARS = makeStars({ seed: 17, count: 90, x0: 0, x1: 800, y0: 0, y1: 520 })
const FAR = makeSkyline({ seed: 29, x0: -120, x1: 1560, baseY: 300, minH: 60, maxH: 230, minW: 40, maxW: 110 })
const NEAR = makeSkyline({ seed: 43, x0: -120, x1: 1560, baseY: 300, minH: 18, maxH: 90, minW: 50, maxW: 130, windowChance: 0.2, antennas: false })

// Where the three feature cards float around the drawing (desktop).
const CARD_SPOTS = [
  { style: { top: '10%', right: '5%' }, depth: 34, float: { '--t': '5.5s', '--dy': '-12px' } },
  { style: { top: '25%', left: '4%' }, depth: 46, float: { '--t': '6.5s', '--d': '-2s', '--dy': '-10px' } },
  { style: { top: '43%', right: '3%' }, depth: 40, float: { '--t': '6s', '--d': '-4s', '--dy': '-12px' } },
]

function Mini({ kind, index }) {
  if (kind === 'bar') {
    return (
      <span className="mt-2 block h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
        <span
          className="rs-bar block h-full w-full rounded-full"
          style={{ background: 'linear-gradient(90deg, var(--role-a), var(--role-b))', '--to': 0.72 + index * 0.08, '--d': `${index * 0.4}s` }}
        />
      </span>
    )
  }
  if (kind === 'dots') {
    return (
      <span className="mt-2 flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="rs-dot h-2 w-2 rounded-full" style={{ '--d': `${i * 0.35}s` }} />
        ))}
      </span>
    )
  }
  return (
    <span className="absolute right-3 top-3 flex h-2.5 w-2.5">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-70" style={{ background: 'var(--role-a)' }} />
      <span className="relative inline-flex h-2.5 w-2.5 rounded-full" style={{ background: 'var(--role-b)' }} />
    </span>
  )
}

function FeatureCard({ card, index, px, py, spot }) {
  const x = useTransform(px, (v) => v * -spot.depth)
  const y = useTransform(py, (v) => v * -spot.depth * 0.6)
  const Icon = card.icon
  return (
    <motion.div style={{ ...spot.style, x, y }} className={`absolute z-20 [perspective:900px] ${index === 2 ? 'hidden 2xl:block' : ''}`}>
      <motion.div
        initial={{ opacity: 0, rotateX: -75, y: 40, scale: 0.85 }}
        animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
        exit={{ opacity: 0, rotateX: 70, y: -26, scale: 0.9, transition: { duration: 0.3, delay: index * 0.04 } }}
        transition={{ type: 'spring', stiffness: 170, damping: 17, delay: 0.35 + index * 0.13 }}
      >
        <div className="rs-float" style={spot.float}>
          <motion.div
            whileHover={{ scale: 1.06, rotate: index % 2 ? 1.5 : -1.5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="relative w-52 rounded-2xl border border-ink/12 bg-navy-900/55 p-3.5 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.75)] backdrop-blur-md"
            style={{ boxShadow: '0 24px 50px -24px rgba(0,0,0,0.7), inset 0 1px 0 color-mix(in oklab, var(--role-a) 25%, transparent)' }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'linear-gradient(135deg, var(--role-a), var(--role-b))', color: 'var(--role-on)' }}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
              </span>
              <span className="min-w-0 pr-3">
                <span className="block text-[13px] font-semibold leading-tight text-ink">{card.title}</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-ink/55">{card.sub}</span>
              </span>
            </div>
            <Mini kind={card.mini} index={index} />
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  )
}

const headline = {
  hidden: { opacity: 0, y: 26, filter: 'blur(12px)', clipPath: 'inset(-10% 100% -10% 0)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', clipPath: 'inset(-10% 0% -10% 0)', transition: { duration: 0.95, ease: EASE } },
  exit: { opacity: 0, y: -16, filter: 'blur(8px)', transition: { duration: 0.28 } },
}
const rise = {
  hidden: { opacity: 0, y: 18 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE, delay: 0.12 + i * 0.12 } }),
  exit: { opacity: 0, y: -10, transition: { duration: 0.22 } },
}

/** Four dots under the words; the current one is a stretched bar in the account colour. */
function RoleDots({ role, onPick, compact }) {
  return (
    <div className={`flex items-center gap-2 ${compact ? '' : 'mt-6'}`}>
      {PORTALS.map((p) => {
        const active = p.key === role
        return (
          <button
            key={p.key}
            type="button"
            onClick={() => onPick?.(p.key)}
            aria-label={p.label}
            aria-pressed={active}
            className="group relative flex h-6 items-center"
          >
            <motion.span
              layout
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              className={`block h-1.5 rounded-full ${active ? 'w-10' : 'w-2.5 bg-ink/25 group-hover:bg-ink/50'}`}
              style={active ? { background: 'linear-gradient(90deg, var(--role-a), var(--role-b))' } : undefined}
            />
          </button>
        )
      })}
    </div>
  )
}

/**
 * The moving picture beside the sign-in forms: the landing page's evening
 * city, one construction scene per kind of account, feature cards floating in
 * depth with the pointer, and a wave of the new colour when the account
 * changes. `compact` is the short header shown above the form on phones.
 */
export default function RoleStage({ role, compact = false, px, py, onPick }) {
  const reduce = useReducedMotion()
  const copy = ROLE_COPY[role] ?? ROLE_COPY.homeowner
  const Scene = ROLE_SCENES[role] ?? ROLE_SCENES.homeowner
  const KickerIcon = copy.icon

  // Parallax layers (desktop only: the compact header gets no pointer values).
  const still = useMotionValue(0)
  const pxv = px ?? still
  const pyv = py ?? still
  const starsX = useTransform(pxv, (v) => v * -6)
  const starsY = useTransform(pyv, (v) => v * -4)
  const cityX = useTransform(pxv, (v) => v * -14)
  const sceneX = useTransform(pxv, (v) => v * -24)
  const sceneY = useTransform(pyv, (v) => v * -10)
  const sceneTilt = useTransform(pxv, (v) => v * 2.5)

  // A wave of the new colour each time the account changes (not on the first paint).
  const first = useRef(true)
  const [wave, setWave] = useState(0)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setWave((w) => w + 1)
  }, [role])
  const origin = compact ? '50% 100%' : '100% 55%'

  return (
    <div
      data-role={role}
      className={`role-theme relative w-full overflow-hidden ${compact ? 'h-[19rem] sm:h-[21rem]' : 'h-full'}`}
      style={{ background: SKY }}
    >
      {/* stars and a shooting star now and then */}
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 800 600"
        preserveAspectRatio="xMidYMin slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={px ? { x: starsX, y: starsY } : undefined}
      >
        <Stars stars={STARS} />
        <g style={{ opacity: 'var(--star-opacity)' }}>
          {[
            [690, 70, '7s', '0s'],
            [520, 40, '9s', '3.5s'],
            [780, 170, '11s', '6s'],
          ].map(([x, y, t, d]) => (
            <line key={x} x1={x} y1={y} x2={x + 46} y2={y - 23} stroke="#fff6dd" strokeWidth="1.6" strokeLinecap="round" className="rs-shoot" style={{ '--t': t, '--d': d }} />
          ))}
        </g>
      </motion.svg>

      {/* a glow of the account colour rising from the horizon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-[20%] h-[70%] fx-pulse-glow"
        style={{
          background:
            'radial-gradient(ellipse 70% 60% at 50% 100%, color-mix(in oklab, var(--role-a) 38%, transparent), color-mix(in oklab, var(--role-b) 14%, transparent) 45%, transparent 72%)',
        }}
      />

      {/* city on the horizon */}
      <motion.div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-x-10 ${compact ? 'bottom-[34%] h-[38%]' : 'bottom-[37%] h-[28%]'}`}
        style={px ? { x: cityX } : undefined}
      >
        <svg viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
          <g opacity="0.9">
            <Skyline data={FAR} fill="var(--skyline-far)" baseY={300} />
          </g>
          <Skyline data={NEAR} fill="var(--skyline-near)" baseY={300} />
        </svg>
      </motion.div>

      {/* the ground, with a blueprint grid gliding towards you */}
      <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden ${compact ? 'h-[34%]' : 'h-[37%]'}`} style={{ background: 'var(--ground)' }}>
        <div
          className="absolute -inset-x-1/2 -top-1/2 h-[200%] [transform:perspective(420px)_rotateX(62deg)] [transform-origin:50%_0%]"
          style={{
            backgroundImage:
              'linear-gradient(color-mix(in oklab, var(--role-a) 55%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklab, var(--role-a) 55%, transparent) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            opacity: 0.16,
            animation: reduce ? undefined : 'rs-grid 3.2s linear infinite',
          }}
        />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, color-mix(in oklab, var(--role-a) 18%, transparent), transparent 35%, var(--ground) 92%)' }} />
      </div>

      {/* the account's construction scene */}
      <motion.div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 z-10 aspect-[560/440] -translate-x-1/2 ${
          compact ? 'bottom-[33%] h-[46%]' : 'bottom-[37%] h-[min(44svh,400px)] max-w-[86%]'
        }`}
        style={px ? { x: sceneX, y: sceneY, rotate: sceneTilt } : undefined}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={role}
            className="h-full w-full"
            initial={{ opacity: 0, scale: 0.82, y: 50, filter: 'blur(10px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.9, y: 30, filter: 'blur(8px)', transition: { duration: 0.3, ease: 'easeIn' } }}
            transition={{ type: 'spring', stiffness: 120, damping: 16 }}
          >
            <Scene />
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* feature cards floating at different depths */}
      {!compact && px && (
        <div className="absolute inset-0 hidden xl:block">
          <AnimatePresence mode="sync">
            {copy.cards.map((card, i) => (
              <FeatureCard key={`${role}-${i}`} card={card} index={i} px={px} py={py} spot={CARD_SPOTS[i]} />
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* the wave of the new colour */}
      {wave > 0 && (
        <>
          <motion.div
            key={`wave-${wave}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30"
            style={{
              background: `radial-gradient(circle at ${origin}, color-mix(in oklab, var(--role-a) 55%, transparent), color-mix(in oklab, var(--role-b) 30%, transparent) 38%, transparent 70%)`,
            }}
            initial={{ clipPath: `circle(0% at ${origin})`, opacity: 1 }}
            animate={{ clipPath: `circle(150% at ${origin})`, opacity: [1, 0.85, 0] }}
            transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.div
            key={`ring-${wave}`}
            aria-hidden="true"
            className="pointer-events-none absolute z-30 h-24 w-24 rounded-full border-2"
            style={{
              borderColor: 'var(--role-a)',
              boxShadow: '0 0 40px var(--role-a), inset 0 0 30px var(--role-b)',
              ...(compact ? { left: 'calc(50% - 3rem)', bottom: '-3rem' } : { right: '-3rem', top: 'calc(55% - 3rem)' }),
            }}
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: 16, opacity: 0 }}
            transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
          />
        </>
      )}

      {/* logo, then the words for this kind of account */}
      <div className={`relative z-20 flex h-full flex-col ${compact ? 'p-5 pb-9' : 'p-10 xl:p-14'}`}>
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} className="flex items-start justify-between">
          <Link to="/" aria-label="Sankalp home" className="inline-block">
            <Logo className={compact ? 'h-10 w-auto' : 'h-14 w-auto'} />
          </Link>
          {compact && <RoleDots role={role} onPick={onPick} compact />}
        </motion.div>

        <div className="mt-auto">
          <AnimatePresence mode="wait">
            <motion.div key={role} initial="hidden" animate="show" exit="exit">
              {!compact && (
                <motion.span
                  variants={rise}
                  custom={0}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.16em] backdrop-blur-md"
                  style={{
                    color: 'var(--role-ink)',
                    borderColor: 'color-mix(in oklab, var(--role-a) 45%, transparent)',
                    background: 'color-mix(in oklab, var(--role-a) 12%, transparent)',
                  }}
                >
                  <KickerIcon className="h-3.5 w-3.5" strokeWidth={2.2} />
                  {copy.kicker}
                </motion.span>
              )}
              <motion.h2
                variants={headline}
                className={`role-gradient-text pb-1 font-display font-bold leading-[1.12] ${
                  compact ? 'max-w-[85%] text-[1.35rem] sm:text-2xl' : 'mt-3 max-w-xl text-[1.85rem] xl:text-[2.15rem] [@media(min-height:860px)]:text-[2.6rem]'
                }`}
              >
                {copy.title}
              </motion.h2>
              {!compact && (
                <motion.p variants={rise} custom={1} className="mt-3 max-w-md text-[15px] leading-relaxed text-ink/75">
                  {copy.text}
                </motion.p>
              )}
            </motion.div>
          </AnimatePresence>
          {!compact && <RoleDots role={role} onPick={onPick} />}
        </div>
      </div>
    </div>
  )
}
