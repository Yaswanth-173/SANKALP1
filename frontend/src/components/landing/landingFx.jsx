import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

const EASE = [0.16, 1, 0.3, 1]

/**
 * A section heading that wipes up into view from behind a mask, sharpening
 * as it rises. Whole text stays in one piece, so the live translator still
 * finds every phrase.
 */
export function RevealHeading({ as = 'h2', className = '', delay = 0, children }) {
  const Tag = motion[as]
  // The outer heading watches the viewport; the inner span carries the mask.
  // (A fully masked element never counts as "in view", so the two are split.)
  return (
    <Tag initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.4 }} className={className}>
      <motion.span
        className="block"
        variants={{
          hidden: { opacity: 0, y: 46, clipPath: 'inset(0 0 100% 0)', filter: 'blur(10px)' },
          show: { opacity: 1, y: 0, clipPath: 'inset(0 0 -20% 0)', filter: 'blur(0px)' },
        }}
        transition={{ duration: 1, delay, ease: EASE }}
      >
        {children}
      </motion.span>
    </Tag>
  )
}

/** A short eyebrow label that slides in with a growing gold rule in front of it. */
export function Eyebrow({ children, className = '' }) {
  return (
    <motion.span
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 0.6 }}
      className={`inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.4em] text-gold-600 dark:text-gold-400 ${className}`}
    >
      <motion.span
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
        className="h-px w-8 origin-right bg-gradient-to-r from-transparent to-gold-500"
      />
      {children}
      <motion.span
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
        className="h-px w-8 origin-left bg-gradient-to-l from-transparent to-gold-500"
      />
    </motion.span>
  )
}

/** Whole sentences that take turns, flipping up out of the way like a split-flap board. */
export function RotatingLines({ lines, interval = 2600, delay = 0, className = '' }) {
  const [i, setI] = useState(0)
  const reduce = useReducedMotion()
  useEffect(() => {
    if (reduce) return undefined
    let timer
    const start = setTimeout(() => {
      timer = setInterval(() => setI((n) => (n + 1) % lines.length), interval)
    }, delay * 1000)
    return () => {
      clearTimeout(start)
      clearInterval(timer)
    }
  }, [lines.length, interval, delay, reduce])

  return (
    <span className={`relative block overflow-hidden ${className}`} style={{ perspective: 600 }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={i}
          initial={{ y: '100%', rotateX: -80, opacity: 0 }}
          animate={{ y: '0%', rotateX: 0, opacity: 1 }}
          exit={{ y: '-100%', rotateX: 80, opacity: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="block origin-bottom"
        >
          {lines[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

const FIREWORK_COLOURS = ['#f6c453', '#ff9f43', '#ffe7a8', '#ffd166', '#ff7a45', '#fff6dd']
// deeper tones that still read against the pale day sky
const FIREWORK_COLOURS_DAY = ['#d97706', '#ea580c', '#b45309', '#f59e0b', '#c2410c']

/**
 * Fireworks over the city: rockets rise from the bottom and burst into gold
 * and ember sparks that fall and fade. Runs only while on screen; off for
 * reduced motion.
 */
export function Fireworks({ className = '', every = 1100 }) {
  const ref = useRef(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    if (reduce) return undefined
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!ctx) return undefined
    let w = 0
    let h = 0
    let raf = 0
    let visible = false
    let last = 0
    let rockets = []
    let sparks = []

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const launch = () => {
      const x = w * (0.12 + Math.random() * 0.76)
      rockets.push({ x, y: h + 6, vx: (Math.random() - 0.5) * 1.4, vy: -(h * 0.016 + Math.random() * h * 0.005), top: h * (0.12 + Math.random() * 0.3), trail: [] })
    }
    const burst = (r) => {
      const day = document.documentElement.getAttribute('data-theme') === 'light'
      const list = day ? FIREWORK_COLOURS_DAY : FIREWORK_COLOURS
      const colour = list[Math.floor(Math.random() * list.length)]
      const n = 46 + Math.floor(Math.random() * 26)
      const power = 2.2 + Math.random() * 2.4
      for (let i = 0; i < n; i += 1) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.12
        const s = power * (0.55 + Math.random() * 0.45)
        sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, decay: 0.011 + Math.random() * 0.012, colour, r: 1 + Math.random() * 1.3 })
      }
      // a soft flash
      sparks.push({ x: r.x, y: r.y, vx: 0, vy: 0, life: 1, decay: 0.08, colour: day ? '#fbbf24' : '#fff6dd', r: 26, flash: true })
    }
    const frame = (now) => {
      if (!visible) {
        raf = 0
        return
      }
      if (now - last > every) {
        last = now
        launch()
        if (Math.random() < 0.35) launch()
      }
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, w, h)
      // glowing light adds up on a night sky; on the day sky it would wash out
      if (document.documentElement.getAttribute('data-theme') !== 'light') ctx.globalCompositeOperation = 'lighter'
      rockets = rockets.filter((r) => {
        r.trail.push([r.x, r.y])
        if (r.trail.length > 10) r.trail.shift()
        r.x += r.vx
        r.y += r.vy
        r.vy *= 0.985
        ctx.strokeStyle = 'rgba(255, 214, 140, 0.55)'
        ctx.lineWidth = 1.6
        ctx.beginPath()
        r.trail.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
        ctx.stroke()
        if (r.y <= r.top || r.vy > -2) {
          burst(r)
          return false
        }
        return true
      })
      sparks = sparks.filter((s) => {
        s.vx *= 0.975
        s.vy = s.vy * 0.975 + 0.045
        s.x += s.vx
        s.y += s.vy
        s.life -= s.decay
        if (s.life <= 0) return false
        ctx.globalAlpha = Math.max(0, s.flash ? s.life * 0.25 : s.life)
        ctx.fillStyle = s.colour
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.flash ? s.r * (1.4 - s.life) : s.r, 0, Math.PI * 2)
        ctx.fill()
        return true
      })
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }
    let greeted = false
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !greeted && w) {
        // the first time it comes into view, open with a burst straight away
        greeted = true
        burst({ x: w * (0.22 + Math.random() * 0.2), y: h * (0.2 + Math.random() * 0.12) })
        burst({ x: w * (0.6 + Math.random() * 0.2), y: h * (0.16 + Math.random() * 0.12) })
        launch()
      }
      if (visible && !raf) raf = requestAnimationFrame(frame)
    })
    resize()
    io.observe(canvas)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [reduce, every])

  if (reduce) return null
  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />
}
