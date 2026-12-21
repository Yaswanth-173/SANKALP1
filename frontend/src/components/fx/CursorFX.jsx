import { useEffect, useRef, useState } from 'react'
import { cursorFxSupported, getCursorFx, onCursorFxChange } from './cursorSetting.js'

// A surveyor's crosshair that trails the pointer, a dot that tracks it
// exactly, and a burst of "welding sparks" on click.
//
// Hover states (set as <html data-cursor="...">):
//   link   - over links/buttons: the crosshair grows and turns 45 degrees
//   label  - over [data-cursor-label="Open"]: a filled badge with that word
//   hidden - over inputs, maps or [data-cursor="native"]: the normal cursor shows
//
// Everything is plain DOM work in event handlers and one rAF loop, so moving
// the mouse never re-renders React.

const HIDDEN = 'input, textarea, select, [contenteditable="true"], .leaflet-container, [data-cursor="native"]'
const LINK =
  'a[href], button:not(:disabled), [role="button"], [role="tab"], [role="link"], label[for], summary, .cursor-pointer, [data-cursor="link"]'
const SPARK_COLORS = ['var(--cursor-color)', '#ff9f43', '#fff1c2']

function CursorFX() {
  const [enabled, setEnabled] = useState(() => getCursorFx() && cursorFxSupported())
  const dotRef = useRef(null)
  const ringRef = useRef(null)
  const labelRef = useRef(null)

  useEffect(() => onCursorFxChange((on) => setEnabled(on && cursorFxSupported())), [])

  useEffect(() => {
    if (!enabled) return undefined
    const root = document.documentElement
    const dot = dotRef.current
    const ring = ringRef.current
    const label = labelRef.current
    let mx = -100
    let my = -100
    let rx = mx
    let ry = my
    let raf = 0
    let shown = false

    root.classList.add('cursor-fx')

    const place = (el, x, y) => {
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`
    }

    const follow = () => {
      rx += (mx - rx) * 0.2
      ry += (my - ry) * 0.2
      place(ring, rx, ry)
      raf = Math.abs(mx - rx) + Math.abs(my - ry) > 0.2 ? requestAnimationFrame(follow) : 0
    }

    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return
      mx = e.clientX
      my = e.clientY
      place(dot, mx, my)
      if (!shown) {
        shown = true
        rx = mx
        ry = my
        place(ring, rx, ry)
        root.classList.add('cursor-shown')
      }
      if (!raf) raf = requestAnimationFrame(follow)
    }

    const onOver = (e) => {
      const el = e.target instanceof Element ? e.target : null
      if (!el) return
      const labelled = el.closest('[data-cursor-label]')
      if (el.closest(HIDDEN)) {
        root.dataset.cursor = 'hidden'
      } else if (labelled) {
        label.textContent = labelled.getAttribute('data-cursor-label')
        root.dataset.cursor = 'label'
      } else if (el.closest(LINK)) {
        root.dataset.cursor = 'link'
      } else {
        delete root.dataset.cursor
      }
    }

    const spark = (x, y) => {
      const count = 9
      for (let i = 0; i < count; i += 1) {
        const s = document.createElement('span')
        s.className = 'cfx-spark'
        const angle = (360 / count) * i + (Math.random() * 24 - 12)
        s.style.setProperty('--x', `${x - 1.5}px`)
        s.style.setProperty('--y', `${y - 4.5}px`)
        s.style.setProperty('--a', `${angle}deg`)
        s.style.setProperty('--r', `${18 + Math.random() * 16}px`)
        s.style.setProperty('--spark', SPARK_COLORS[i % SPARK_COLORS.length])
        s.addEventListener('animationend', () => s.remove(), { once: true })
        document.body.appendChild(s)
      }
    }

    const onDown = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      root.classList.add('cursor-down')
      if (root.dataset.cursor !== 'hidden') spark(e.clientX, e.clientY)
    }
    const onUp = () => root.classList.remove('cursor-down')
    const hide = () => {
      shown = false
      root.classList.remove('cursor-shown')
    }
    const onOut = (e) => {
      if (!e.relatedTarget) hide()
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerover', onOver, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    document.addEventListener('mouseout', onOut)
    window.addEventListener('blur', hide)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerover', onOver)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.removeEventListener('mouseout', onOut)
      window.removeEventListener('blur', hide)
      root.classList.remove('cursor-fx', 'cursor-shown', 'cursor-down')
      delete root.dataset.cursor
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <>
      <div ref={ringRef} className="cfx-ring" aria-hidden="true">
        <svg viewBox="0 0 40 40" fill="none" stroke="currentColor">
          <circle className="cfx-fill" cx="20" cy="20" r="13" strokeWidth="1.3" strokeOpacity="0.8" />
          {/* reticle ticks */}
          <path d="M20 2v6M20 32v6M2 20h6M32 20h6" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.9" />
        </svg>
        <span ref={labelRef} className="cfx-label" />
      </div>
      <div ref={dotRef} className="cfx-dot" aria-hidden="true">
        <span />
      </div>
    </>
  )
}

export default CursorFX
