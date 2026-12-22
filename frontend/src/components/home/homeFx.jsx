import { useEffect, useId, useLayoutEffect, useRef } from 'react'
import { animate, motion, useInView, useReducedMotion } from 'framer-motion'
import { cx } from '../app/ui.jsx'
import AnimatedIcon from '../dashboard/AnimatedIcon.jsx'

const EASE = [0.16, 1, 0.3, 1]

/**
 * A number that counts up from zero the first time it scrolls into view.
 * Only the text of one span changes, frame by frame, so nothing re-renders.
 * People who ask for reduced motion see the final figure straight away.
 */
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString('en-IN'), duration = 1.6, delay = 0, className = '' }) {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const inView = useInView(ref, { once: true, margin: '0px 0px -30px 0px' })
  const target = Number(value) || 0

  useLayoutEffect(() => {
    if (!reduce && ref.current && target) ref.current.textContent = format(0)
    // Only on first paint: later value changes animate from where they are.
  }, [])

  useEffect(() => {
    if (!inView || reduce || !target) return undefined
    const controls = animate(0, target, {
      duration,
      delay,
      ease: EASE,
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = format(v)
      },
    })
    return () => controls.stop()
  }, [inView, reduce, target])

  return (
    <span ref={ref} className={cx('tnum', className)}>
      {format(target)}
    </span>
  )
}

/** Rises and fades in the first time it scrolls into view. */
export function Reveal({ delay = 0, y = 22, className = '', children, ...rest }) {
  return (
    <motion.div
      initial={{ opacity: 0, y, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '0px 0px -40px 0px' }}
      transition={{ duration: 0.7, delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  )
}

/** Children appear one after another (use with RevealItem). */
export function RevealList({ as = 'ul', className = '', stagger = 0.07, delay = 0.1, children }) {
  const Tag = motion[as]
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '0px 0px -30px 0px' }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
    >
      {children}
    </Tag>
  )
}

export function RevealItem({ as = 'li', className = '', x = 0, y = 12, children, ...rest }) {
  const Tag = motion[as]
  return (
    <Tag
      className={className}
      variants={{
        hidden: { opacity: 0, x, y },
        show: { opacity: 1, x: 0, y: 0, transition: { duration: 0.55, ease: EASE } },
      }}
      {...rest}
    >
      {children}
    </Tag>
  )
}

/** Round progress dial that fills to `value` (0–100) with a gold-to-sunset stroke. */
export function ProgressRing({ value = 0, size = 112, stroke = 9, className = '', orbit = false, children }) {
  const id = useId().replace(/:/g, '')
  const pct = Math.max(0, Math.min(100, Number(value) || 0))
  const r = (size - stroke) / 2
  return (
    <div className={cx('relative shrink-0', className)} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={`ring-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--home-a)" />
            <stop offset="100%" stopColor="var(--home-b)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-ink/[0.08]" />
        {/* faint ticks every 10% */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          pathLength="100"
          strokeDasharray="0.4 9.6"
          className="text-ink/[0.14]"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#ring-${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: pct / 100 }}
          viewport={{ once: true }}
          transition={{ duration: 1.8, delay: 0.35, ease: EASE }}
          className="home-ring-glow"
          style={{ opacity: pct ? 1 : 0 }}
        />
        {/* a spark that keeps circling the track, so the ring never looks still */}
        {orbit && (
          <g className="home-ring-orbit" style={{ transformOrigin: `${size / 2}px ${size / 2}px` }}>
            <circle cx={size / 2 + r} cy={size / 2} r={stroke / 2.4} fill="var(--home-a)" className="home-ring-spark" />
          </g>
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}

/** Soft moving placeholder shown while the dashboard loads. */
export function Shimmer({ className = '' }) {
  return <div className={cx('home-shimmer rounded-xl', className)} aria-hidden="true" />
}

/** A delivery truck driving along a road: used where no shop is listed yet. */
export function TruckRoad({ className = '' }) {
  return (
    <div aria-hidden="true" className={`home-road tone-sky relative h-16 w-64 max-w-full overflow-hidden ${className}`}>
      <span className="home-road-line" />
      <span className="home-road-truck home-tone-text">
        <AnimatedIcon name="truck" loop className="h-9 w-9" />
      </span>
    </div>
  )
}

/**
 * Tracks the pointer over an element and sets --px and --py (-1 to 1) on
 * it, for depth and tilt effects in CSS. Mouse only; nothing happens for
 * touch or when someone asks for reduced motion.
 */
export function usePointerDepth(ref) {
  const reduce = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || reduce) return undefined
    let frame = 0
    const set = (x, y) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--px', x.toFixed(3))
        el.style.setProperty('--py', y.toFixed(3))
      })
    }
    const move = (e) => {
      if (e.pointerType !== 'mouse') return
      const r = el.getBoundingClientRect()
      set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1)
    }
    const leave = () => set(0, 0)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [ref, reduce])
}
