// "Cursor effects" on/off. Kept on this device only (localStorage), so the
// account's saved preferences on the server are unchanged.
const KEY = 'sankalp:cursor-fx'
const EVENT = 'sankalp:cursor-fx'

export function getCursorFx() {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}

export function setCursorFx(on) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: on }))
}

export function onCursorFxChange(fn) {
  const handler = (e) => fn(Boolean(e.detail))
  window.addEventListener(EVENT, handler)
  return () => window.removeEventListener(EVENT, handler)
}

/** True when the device has a mouse/trackpad and the user hasn't asked for reduced motion. */
export function cursorFxSupported() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
