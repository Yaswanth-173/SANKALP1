/**
 * Small building blocks for the signed-in app, so every screen shares the
 * same quiet, product-grade look: hairline borders, tabular figures,
 * restrained brass accent. Colours come from the app palette tokens in
 * index.css (navy-* = surfaces, ink = text, gold-* = brass).
 */
import { useState } from 'react'
import { Link } from 'react-router'
import { appLocale } from '../../i18n/locale.js'
import AnimatedIcon from '../dashboard/AnimatedIcon.jsx'
import { imageThumb } from '../../utils/upload.js'

export function cx(...parts) {
  return parts.filter(Boolean).join(' ')
}

/* ---------------- Surfaces ---------------- */

export function Card({ as: Tag = 'div', className = '', children, ...rest }) {
  return (
    <Tag className={cx('app-card', className)} {...rest}>
      {children}
    </Tag>
  )
}

/** Card header row: title (+ optional hint) on the left, actions on the right. */
export function CardHeader({ title, hint, action, className = '' }) {
  return (
    <div className={cx('flex items-center justify-between gap-3 border-b border-[var(--app-line)] px-4 py-3 sm:px-5', className)}>
      <div className="min-w-0">
        <h2 className="truncate text-[13.5px] font-semibold text-ink">{title}</h2>
        {hint && <p className="mt-0.5 truncate text-xs text-ink/50">{hint}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  )
}

/* ---------------- Buttons ---------------- */

const BUTTON = {
  primary:
    'bg-gold-500 text-charcoal hover:bg-gold-400 dark:hover:bg-gold-300 border border-black/5 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]',
  secondary: 'bg-navy-900 text-ink border border-[var(--app-line-strong)] hover:bg-navy-800',
  ghost: 'text-ink/70 hover:text-ink hover:bg-ink/[0.06] border border-transparent',
  danger: 'text-red-400 border border-red-400/30 hover:bg-red-400/10',
}
const SIZE = {
  sm: 'h-8 px-3 text-[13px] gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
}

export function buttonClass(variant = 'secondary', size = 'md', className = '') {
  return cx(
    'inline-flex shrink-0 items-center justify-center rounded-lg font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500',
    BUTTON[variant],
    SIZE[size],
    className,
  )
}

export function Button({ variant, size, className, to, type = 'button', children, ...rest }) {
  const cls = buttonClass(variant, size, className)
  if (to) {
    return (
      <Link to={to} className={cls} {...rest}>
        {children}
      </Link>
    )
  }
  return (
    <button type={type} className={cls} {...rest}>
      {children}
    </button>
  )
}

/* ---------------- Status & data ---------------- */

const TONE = {
  neutral: 'bg-ink/[0.06] text-ink/70',
  brass: 'bg-gold-500/15 text-gold-400',
  moss: 'bg-emerald-500/15 text-emerald-400',
  brick: 'bg-red-500/15 text-red-400',
  steel: 'bg-blue-500/15 text-blue-400',
  ochre: 'bg-amber-500/15 text-amber-400',
  plum: 'bg-violet-500/15 text-violet-400',
}
const DOT = {
  neutral: 'bg-ink/40',
  brass: 'bg-gold-500',
  moss: 'bg-emerald-500',
  brick: 'bg-red-500',
  steel: 'bg-blue-500',
  ochre: 'bg-amber-500',
  plum: 'bg-violet-500',
}

/** Small status label with a coloured dot (never colour alone: always a word). */
export function Badge({ tone = 'neutral', dot = true, className = '', children }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11.5px] font-medium', TONE[tone], className)}>
      {dot && <span className={cx('h-1.5 w-1.5 rounded-full', DOT[tone])} />}
      {children}
    </span>
  )
}

export function dotClass(tone = 'neutral') {
  return DOT[tone]
}

/** Thin progress bar; `tone` picks the fill colour. */
export function Meter({ value = 0, tone = 'brass', className = '', label }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0))
  const fill = { brass: 'bg-gold-500', moss: 'bg-emerald-500', brick: 'bg-red-500', steel: 'bg-blue-500', ochre: 'bg-amber-500' }[tone]
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cx('h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.08]', className)}
    >
      <div className={cx('app-meter-fill h-full rounded-full transition-[width] duration-700 ease-out', fill)} style={{ width: `${pct}%` }} />
    </div>
  )
}

/** Initials avatar with a stable, muted colour per name. */
const AVATAR_TONES = [
  'bg-[#e9dcc3] text-[#6b4f1d]',
  'bg-[#d8e4d5] text-[#33583c]',
  'bg-[#d9e2ee] text-[#2f4f75]',
  'bg-[#ecd8cf] text-[#7a3d24]',
  'bg-[#e2d9ea] text-[#55407a]',
]
export function initialsOf(name = '') {
  return (
    name
      .replace(/\(.*?\)/g, '')
      .split(/[\s,]+/)
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || '?'
  )
}
/** A person's profile photo when they have one, otherwise their initials. */
export function Avatar({ name = '', size = 32, src = null, className = '' }) {
  const [broken, setBroken] = useState(null)
  if (src && broken !== src) {
    return (
      <img
        src={imageThumb(src, Math.round(size * 2), Math.round(size * 2), 'face')}
        alt=""
        aria-hidden="true"
        draggable={false}
        loading="lazy"
        onError={() => setBroken(src)}
        style={{ width: size, height: size }}
        className={cx('inline-block shrink-0 rounded-full object-cover ring-1 ring-ink/10', className)}
      />
    )
  }
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.36) }}
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-semibold', AVATAR_TONES[h % AVATAR_TONES.length], className)}
    >
      {initialsOf(name)}
    </span>
  )
}

/** Labelled figure for summary rows. */
export function Stat({ label, value, sub, className = '', children }) {
  return (
    <div className={cx('min-w-0', className)}>
      <p className="text-xs font-medium text-ink/55">{label}</p>
      <p className="tnum mt-1 truncate text-xl font-semibold tracking-tight text-ink">{value}</p>
      {sub && <p className="mt-0.5 truncate text-xs text-ink/50">{sub}</p>}
      {children}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, children, action, className = '' }) {
  return (
    <div className={cx('flex flex-col items-center px-6 py-12 text-center', className)}>
      {Icon && (
        <span className="ai-host app-empty-icon mb-4 flex h-16 w-16 items-center justify-center rounded-full">
          <AnimatedIcon icon={Icon} loop className="h-7 w-7" />
        </span>
      )}
      <p className="text-sm font-semibold text-ink">{title}</p>
      {children && <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-ink/55">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* ---------------- Formatting ---------------- */

const INR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
export const formatINR = (n) => INR.format(Number(n) || 0)

/** ₹48 L / ₹1.2 Cr / ₹9,600 — the way Indian builders talk about money. */
export function formatINRShort(n) {
  const v = Number(n) || 0
  if (Math.abs(v) >= 1e7) return `₹${(v / 1e7).toFixed(v % 1e7 === 0 ? 0 : 2).replace(/\.?0+$/, '')} Cr`
  if (Math.abs(v) >= 1e5) return `₹${(v / 1e5).toFixed(1).replace(/\.0$/, '')} L`
  return formatINR(v)
}

export function formatDay(dateKeyOrDate, opts = { day: 'numeric', month: 'short' }) {
  if (!dateKeyOrDate) return ''
  const d = typeof dateKeyOrDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateKeyOrDate)
    ? new Date(`${dateKeyOrDate}T00:00:00`)
    : new Date(dateKeyOrDate)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(appLocale(), opts)
}

export function relativeTime(date) {
  const d = new Date(date)
  const diff = (Date.now() - d.getTime()) / 1000
  if (Number.isNaN(diff)) return ''
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} d ago`
  return d.toLocaleDateString(appLocale(), { day: 'numeric', month: 'short' })
}
