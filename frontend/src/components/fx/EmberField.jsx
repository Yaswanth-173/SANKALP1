import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'

const LINK_RANGE = 150 // px: sparks this close to the pointer are joined to it by a fine line
const PUSH_RANGE = 120 // px: sparks this close move out of the pointer's way

/**
 * Glowing sparks rising slowly across the page in the account colours
 * (--role-a / --role-b of the nearest .role-theme). They move aside around a
 * mouse pointer and draw fine blueprint lines to it; the pointer itself is
 * never replaced. `burst` = { x, y, id } throws a shower of sparks from that
 * point (used when the account type changes). Off for reduced motion.
 */
export default function EmberField({ burst, className = '', contained = false, count }) {
  const canvasRef = useRef(null)
  const burstQueue = useRef([])
  const reduce = useReducedMotion()

  useEffect(() => {
    if (burst) burstQueue.current.push(burst)
  }, [burst])

  useEffect(() => {
    if (reduce) return undefined
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!ctx) return undefined

    const small = window.matchMedia('(max-width: 1023px)').matches
    const COUNT = count ? (small ? Math.round(count * 0.4) : count) : small ? 26 : 70
    let visible = true
    let width = 0
    let height = 0
    let raf = 0
    let colors = ['#f6c453', '#ff9f43']
    let light = false
    let lastStyleRead = 0
    const pointer = { x: -9999, y: -9999 }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const spark = (anywhere) => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : height + 10 + Math.random() * 40,
      vx: 0,
      vy: 0,
      rise: 0.18 + Math.random() * 0.5,
      r: 0.5 + Math.random() * 1.3,
      phase: Math.random() * Math.PI * 2,
      tone: Math.random() < 0.6 ? 0 : 1,
      life: Infinity,
    })

    resize()
    let sparks = Array.from({ length: COUNT }, () => spark(true))

    const readStyle = (now) => {
      if (now - lastStyleRead < 160) return
      lastStyleRead = now
      const style = getComputedStyle(canvas)
      const a = style.getPropertyValue('--role-a').trim()
      const b = style.getPropertyValue('--role-b').trim()
      if (a) colors = [a, b || a]
      light = document.documentElement.getAttribute('data-theme') === 'light'
    }

    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return
      const r = canvas.getBoundingClientRect()
      pointer.x = e.clientX - r.left
      pointer.y = e.clientY - r.top
    }
    const onLeave = () => {
      pointer.x = -9999
      pointer.y = -9999
    }

    const frame = (now) => {
      if (!visible) {
        raf = 0
        return
      }
      readStyle(now)
      // Sparks thrown out by a change of account type.
      while (burstQueue.current.length) {
        const b = burstQueue.current.shift()
        const r = canvas.getBoundingClientRect()
        for (let i = 0; i < 34; i += 1) {
          const angle = (Math.PI * 2 * i) / 34 + Math.random() * 0.3
          const speed = 2.2 + Math.random() * 4.2
          sparks.push({
            x: b.x - r.left,
            y: b.y - r.top,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            rise: 0.25,
            r: 0.8 + Math.random() * 1.8,
            phase: Math.random() * Math.PI * 2,
            tone: i % 2,
            life: 70 + Math.random() * 50,
          })
        }
      }

      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = light ? 'source-over' : 'lighter'
      const near = []

      for (const s of sparks) {
        s.phase += 0.02
        const dx = s.x - pointer.x
        const dy = s.y - pointer.y
        const dist = Math.hypot(dx, dy)
        if (dist < PUSH_RANGE && dist > 0.1) {
          const push = (1 - dist / PUSH_RANGE) * 0.9
          s.vx += (dx / dist) * push
          s.vy += (dy / dist) * push
        }
        if (dist < LINK_RANGE) near.push([s, dist])
        s.vx *= 0.94
        s.vy *= 0.94
        s.x += s.vx + Math.sin(s.phase) * 0.25
        s.y += s.vy - s.rise
        if (s.life !== Infinity) s.life -= 1
      }
      sparks = sparks.filter((s) => s.life > 0 && s.y > -20 && s.x > -40 && s.x < width + 40)
      while (sparks.length < COUNT) sparks.push(spark(false))

      // Fine lines from the pointer to the closest sparks.
      near.sort((p, q) => p[1] - q[1])
      ctx.lineWidth = 1
      for (const [s, dist] of near.slice(0, 7)) {
        ctx.globalAlpha = (1 - dist / LINK_RANGE) * (light ? 0.35 : 0.45)
        ctx.strokeStyle = colors[s.tone]
        ctx.beginPath()
        ctx.moveTo(pointer.x, pointer.y)
        ctx.lineTo(s.x, s.y)
        ctx.stroke()
      }

      for (const s of sparks) {
        const fade = s.life === Infinity ? 1 : Math.min(1, s.life / 40)
        const flicker = 0.65 + Math.sin(s.phase * 3) * 0.35
        ctx.fillStyle = colors[s.tone]
        ctx.globalAlpha = (light ? 0.08 : 0.1) * fade * flicker
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r * 3.2, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = (light ? 0.7 : 0.9) * fade * flicker
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }

    // Sleep while scrolled out of view.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !raf) raf = requestAnimationFrame(frame)
    })
    io.observe(canvas)
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [reduce, count])

  if (reduce) return null
  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none ${contained ? 'absolute' : 'fixed'} inset-0 h-full w-full ${className}`} />
}
