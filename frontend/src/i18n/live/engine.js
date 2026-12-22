// Shows the whole interface in Telugu or Hindi without touching how pages
// are written. It watches what React puts on the screen and swaps each piece
// of interface text for its translation from the phrase table:
//   - exact phrases ("Add expense"),
//   - phrases with values in them ("Showing {0} of {1}"), where the values
//     are kept and translated too if they are words,
//   - placeholder, title, aria-label and alt attributes.
// Only a text node's characters are changed, never the nodes themselves, so
// React keeps working normally. When React later changes a text, the new
// English is picked up and translated again.
//
// Anything inside [data-no-translate] (notes, chat messages and other things
// people typed) and anything in a form field is left exactly as it is.
//
// Phrase table keys can start with a marker:
//   ~  the {0} parts may hold any text, e.g. a person's name ("Customer: {0}")
//   @  only used for button labels and tooltips ("Open {0}"), never page text
// Without a marker, a short phrase only matches when its {0} parts are numbers,
// dates, codes or known words, so text people typed that happens to start
// with "Open …" or "Added …" is never rearranged.

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt']
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE', 'TEMPLATE'])
const LATIN = /[A-Za-z]/
// Symbols that sit around a phrase without changing it: "+ Add task",
// "← Back", "Price:", "Loading…", "Phone *".
const EDGE = /^([\s+←→↗·•—–\-*:(]*)([\s\S]*?)([\s.:!?…*→↗)]*)$/

const norm = (s) => s.replace(/\s+/g, ' ').trim()
// How much English is left in a translated line (words of two letters or more).
const englishWords = (s) => (s.match(/[A-Za-z]{2,}/g) || []).length
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// A phrase with at least this many fixed letters is specific enough to match
// whatever its {0} parts hold.
const SPECIFIC = 12
const EMAIL = /[\w.+-]+@[\w.-]+\.\w+/g
const CODE_ID = /\b[A-Z]{2,}-[\w-]+\b/g
// Words that are fine to leave inside a value: units and short codes
// ("2.6 t", "OPC 53", "₹48 L", "SV-0001").
const CODE_WORD = /^(?:[A-Z][A-Z0-9]{0,5}|[a-z]{1,2}|\d[\w.]*)$/

function compilePattern(source, target) {
  const parts = source.split(/(\{\d+\})/)
  let re = '^'
  const order = []
  const literals = []
  parts.forEach((p, i) => {
    const m = p.match(/^\{(\d+)\}$/)
    if (m) {
      // A value written inside brackets, like "(Supervisor)", holds no brackets itself,
      // so "Rao (Supervisor) (Supervisor)" splits at the last pair.
      const bracketed = /\($/.test(parts[i - 1] || '') && /^\)/.test(parts[i + 1] || '')
      re += bracketed ? '([^()]+?)' : '([\\s\\S]+?)'
      order.push(Number(m[1]))
      return
    }
    if (!p) return
    // A space in the phrase must be a real space on screen, so a short word
    // like "on" never matches inside a longer one like "Construction".
    let lit = p
    if (i === 0) lit = lit.replace(/^\s+/, '')
    if (i === parts.length - 1) lit = lit.replace(/\s+$/, '')
    re += lit.split(/(\s+)/).map((x) => (/^\s+$/.test(x) ? '\\s+' : escapeRe(x))).join('')
    const n = norm(p)
    if (n) literals.push(n)
  })
  re += '$'
  const weight = literals.join('').replace(/[^A-Za-z]/g, '').length
  return { re: new RegExp(re), order, target, literals, weight }
}

export function createTranslator(table, langIndex) {
  const exact = new Map()
  const patterns = []
  for (const [key, row] of Object.entries(table)) {
    const target = row?.[langIndex]
    if (!target) continue
    const marker = key[0] === '~' || key[0] === '@' ? key[0] : ''
    const source = marker ? key.slice(1) : key
    if (/\{\d+\}/.test(source)) {
      const p = compilePattern(source, target)
      if (!p.weight && !marker) continue // a pattern needs real words to match on
      p.anyValue = marker === '~' || marker === '@' || p.weight >= SPECIFIC
      p.attrOnly = marker === '@'
      patterns.push(p)
    } else if (!marker) exact.set(norm(source), target)
  }
  // The most specific phrase (most fixed words) is tried first.
  patterns.sort((a, b) => b.weight - a.weight)
  const cache = new Map()

  // A value inside a phrase is safe to keep when it has no English words left
  // after translation, or only units, codes, IDs and email addresses.
  const isValue = (v) => {
    const rest = v.replace(EMAIL, ' ').replace(CODE_ID, ' ')
    return (rest.match(/[A-Za-z][\w.]*/g) || []).every((w) => CODE_WORD.test(w))
  }

  function translateCore(core, depth, inAttr) {
    if (exact.has(core)) return exact.get(core)
    for (const p of patterns) {
      if (p.attrOnly && !inAttr) continue
      if (!p.literals.every((l) => core.includes(l))) continue
      const m = core.match(p.re)
      if (!m) continue
      const values = m.slice(1).map((v) => {
        const t = depth < 3 ? translate(v, depth + 1, inAttr) : null
        return t ?? v
      })
      if (!p.anyValue && !inAttr && !values.every(isValue)) continue
      const out = p.target.replace(/\{(\d+)\}/g, (_, i) => values[p.order.indexOf(Number(i))] ?? '')
      // A catch-all like "~{0} · {1}" that changed nothing hasn't translated
      // anything; saying so lets the text be tried piece by piece instead.
      if (out === core) continue
      return out
    }
    return null
  }

  // "Saved" and "saved" share one entry: try the other first-letter case too.
  function withCase(core, depth, inAttr) {
    let t = translateCore(core, depth, inAttr)
    if (t == null && core.length > 1 && /[A-Z]/.test(core[0])) t = translateCore(core[0].toLowerCase() + core.slice(1), depth, inAttr)
    if (t == null && /[a-z]/.test(core[0])) t = translateCore(core[0].toUpperCase() + core.slice(1), depth, inAttr)
    return t
  }

  /** Translation of `text` (spacing and edge symbols kept), or null. */
  function translate(text, depth = 0, inAttr = false) {
    if (!text || !LATIN.test(text)) return null
    const key = (inAttr ? '@' : '') + text
    if (depth === 0 && cache.has(key)) return cache.get(key)
    let out = null
    // 1. The whole text as written (keeps its own full stop, colon, etc.).
    const full = norm(text)
    const t1 = withCase(full, depth, inAttr)
    if (t1 != null) {
      out = text.match(/^\s*/)[0] + t1 + text.match(/\s*$/)[0]
    } else {
      // 2. Without symbols around it: "+ Add task", "Price:", "Loading…".
      const [, lead, body, trail] = text.match(EDGE)
      const core = norm(body)
      if (core && core !== full && LATIN.test(core)) {
        const t2 = withCase(core, depth, inAttr)
        if (t2 != null) out = lead + t2 + trail
      }
    }
    if (depth === 0) cache.set(key, out)
    return out
  }

  return { translate, translateAttr: (text) => translate(text, 0, true) }
}

/** Attaches a translator to the page. Returns a function that detaches it. */
export function attachLiveTranslation(root, translator) {
  const texts = new WeakMap() // Text -> { orig, shown }
  const attrs = new WeakMap() // Element -> { [attr]: { orig, shown } }

  const skipped = (el) => {
    for (let n = el; n && n !== root.parentNode; n = n.parentElement) {
      if (n.nodeType !== 1) continue
      if (SKIP_TAGS.has(n.tagName) || n.hasAttribute('data-no-translate') || n.isContentEditable) return true
    }
    return false
  }

  const originalOf = (node) => {
    const rec = texts.get(node)
    if (rec && node.nodeValue === rec.shown) return rec.orig
    return node.nodeValue
  }
  const show = (node, orig, value) => {
    texts.set(node, { orig, shown: value })
    if (node.nodeValue !== value) node.nodeValue = value
  }

  // Translate one run of neighbouring text nodes. React splits "Showing {a}
  // of {b}" or "Price (₹ per {unit})" into several, so the run is first tried
  // as one phrase, and used only if it leaves no more English than
  // translating each piece on its own.
  function translateRun(run) {
    const origs = run.map(originalOf)
    const each = origs.map((o) => translator.translate(o))
    if (run.length > 1) {
      const joined = translator.translate(origs.join(''))
      if (joined != null && englishWords(joined) <= englishWords(each.map((t, i) => t ?? origs[i]).join(''))) {
        run.forEach((k, i) => show(k, origs[i], i === 0 ? joined : ''))
        return
      }
    }
    run.forEach((k, i) => show(k, origs[i], each[i] ?? origs[i]))
  }

  // Translate the direct text children of an element, run by run (an input
  // or icon between pieces of text ends a run).
  function translateChildren(el) {
    if (!el || el.nodeType !== 1 || skipped(el)) return
    let run = []
    for (const k of el.childNodes) {
      if (k.nodeType === 3) run.push(k)
      else if (run.length) {
        translateRun(run)
        run = []
      }
    }
    if (run.length) translateRun(run)
  }

  function translateAttrs(el) {
    // A text box's contents are what someone typed and are never touched, but
    // its placeholder and labels are the app's own words, so those still change.
    if (el.tagName === 'TEXTAREA' ? el.hasAttribute('data-no-translate') || skipped(el.parentElement) : skipped(el)) return
    for (const name of ATTRS) {
      if (!el.hasAttribute(name)) continue
      const cur = el.getAttribute(name)
      const recs = attrs.get(el) || {}
      const rec = recs[name]
      const orig = rec && cur === rec.shown ? rec.orig : cur
      const t = translator.translateAttr(orig)
      recs[name] = { orig, shown: t ?? orig }
      attrs.set(el, recs)
      if (t != null && cur !== t) el.setAttribute(name, t)
    }
  }

  function walk(node) {
    if (node.nodeType === 3) return translateChildren(node.parentElement)
    if (node.nodeType !== 1) return
    if (node.tagName === 'TEXTAREA') return translateAttrs(node)
    if (skipped(node)) return
    translateAttrs(node)
    translateChildren(node)
    const tree = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) =>
        SKIP_TAGS.has(n.tagName) || n.hasAttribute('data-no-translate') || n.isContentEditable
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    })
    for (let el = tree.nextNode(); el; el = tree.nextNode()) {
      translateAttrs(el)
      translateChildren(el)
    }
    // The walk above leaves text boxes out entirely; give their hints a pass.
    for (const box of node.getElementsByTagName('textarea')) translateAttrs(box)
  }

  const observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') {
        const rec = texts.get(r.target)
        if (rec && r.target.nodeValue === rec.shown) continue // our own change
        translateChildren(r.target.parentElement)
      } else if (r.type === 'childList') {
        r.addedNodes.forEach(walk)
        if (r.target.nodeType === 1) translateChildren(r.target)
      } else if (r.type === 'attributes') {
        const rec = attrs.get(r.target)?.[r.attributeName]
        if (rec && r.target.getAttribute(r.attributeName) === rec.shown) continue
        translateAttrs(r.target)
      }
    }
  })

  // Pop-up questions ("Remove … from this project?") are drawn by the browser,
  // outside the page, so their text is translated on the way in.
  const native = { confirm: window.confirm, alert: window.alert, prompt: window.prompt }
  const popup = (msg) => (typeof msg === 'string' ? translator.translate(msg) ?? msg : msg)
  window.confirm = (msg) => native.confirm.call(window, popup(msg))
  window.alert = (msg) => native.alert.call(window, popup(msg))
  window.prompt = (msg, value) => native.prompt.call(window, popup(msg), value)

  // The browser tab's title.
  const pageTitle = document.title
  document.title = translator.translate(pageTitle) ?? pageTitle

  walk(root)
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS })

  return function detach() {
    observer.disconnect()
    Object.assign(window, native)
    document.title = pageTitle
    // Put the English back on anything still on screen.
    const tree = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)
    for (let n = tree.currentNode; n; n = tree.nextNode()) {
      if (n.nodeType === 3) {
        const rec = texts.get(n)
        if (rec && n.nodeValue === rec.shown) n.nodeValue = rec.orig
      } else {
        const recs = attrs.get(n)
        if (recs) for (const [name, rec] of Object.entries(recs)) if (n.getAttribute(name) === rec.shown) n.setAttribute(name, rec.orig)
      }
    }
  }
}
