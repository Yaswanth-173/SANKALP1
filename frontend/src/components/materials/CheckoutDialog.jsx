import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Spinner from '../Spinner.jsx'
import FormField from '../FormField.jsx'
import { Button, buttonClass, cx, formatINR } from '../app/ui.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { apiFetch } from '../../utils/api.js'

// Same rule as the server (validators/common.js).
const PHONE_RE = /^(?:\+91[\s-]?)?[6-9]\d{9}$/
const OTHER = 'other'
const MAX_QTY = 100000

// Kept for this visit so a second order doesn't mean typing it all again.
// Tied to the signed-in account, so someone else signing in on the same
// browser never sees the previous person's projects or phone number.
const memory = { userId: null, projects: null, lastDelivery: null }
function memoryFor(userId) {
  if (memory.userId !== userId) Object.assign(memory, { userId, projects: null, lastDelivery: null })
  return memory
}

/** A project's address as the shop needs it: the street address plus the town if it isn't already in it. */
function projectAddress(p) {
  const address = p.address?.trim() || ''
  const town = p.location?.trim() || ''
  if (!address) return town
  if (!town || address.toLowerCase().includes(town.toLowerCase())) return address
  return `${address}, ${town}`
}

const textareaClass = (error) =>
  cx(
    'w-full resize-none rounded-lg border bg-navy-900 px-3 py-2.5 text-sm text-ink outline-none transition-all placeholder:text-ink/30 focus:ring-2',
    error
      ? 'border-red-400/60 focus:border-red-400 focus:ring-red-400/20'
      : 'border-[var(--app-line-strong)] focus:border-gold-500 focus:ring-gold-500/20',
  )

/** Address boxes per choice: each project starts with its own address, "another address" starts empty. */
function addressesFor(list, last) {
  const byChoice = { [OTHER]: last?.choice === OTHER ? last.address : '' }
  for (const p of list) byChoice[p.id] = last?.choice === p.id ? last.address : projectAddress(p)
  return byChoice
}
function firstChoice(list, byChoice, last) {
  if (last && byChoice[last.choice] !== undefined) return last.choice
  return list.find((p) => projectAddress(p))?.id ?? OTHER
}

/**
 * Confirms an order with one shop and asks where to deliver it.
 * `order`: { shopId, shopName, items: [{ id, name, unit, price, quantity }], editableQuantity }
 * or null when closed. `onPlaced(data, items)` runs after the server accepts it.
 */
export default function CheckoutDialog({ order, onClose, onPlaced }) {
  return <AnimatePresence>{order && <CheckoutForm key="checkout" order={order} onClose={onClose} onPlaced={onPlaced} />}</AnimatePresence>
}

function CheckoutForm({ order, onClose, onPlaced }) {
  const { user } = useAuth()
  const [mem] = useState(() => memoryFor(user?.id ?? null))
  const [projects, setProjects] = useState(mem.projects)
  const [addresses, setAddresses] = useState(() => addressesFor(mem.projects ?? [], mem.lastDelivery))
  const [choice, setChoice] = useState(() => (mem.projects ? firstChoice(mem.projects, addressesFor(mem.projects, mem.lastDelivery), mem.lastDelivery) : OTHER))
  const [phone, setPhone] = useState(() => mem.lastDelivery?.phone ?? user?.phone ?? '')
  const [note, setNote] = useState('')
  const [quantity, setQuantity] = useState(() => order.items[0]?.quantity || 1)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const addressRef = useRef(null)

  // Load the projects to offer as delivery addresses. Fetched every time, so a
  // project made a minute ago is there; what was already shown stays as edited.
  useEffect(() => {
    let cancelled = false
    const hadList = Boolean(mem.projects)
    const fill = (list) => {
      if (cancelled) return
      const fresh = addressesFor(list, mem.lastDelivery)
      setProjects(list)
      setAddresses((prev) => (hadList ? { ...fresh, ...prev } : fresh))
      if (!hadList) setChoice(firstChoice(list, fresh, mem.lastDelivery))
      else setChoice((c) => (c === OTHER || list.some((p) => p.id === c) ? c : firstChoice(list, fresh, null)))
    }
    apiFetch('/api/projects')
      .then((d) => {
        mem.projects = d.projects ?? []
        fill(mem.projects)
      })
      .catch(() => fill(mem.projects ?? []))
    return () => {
      cancelled = true
    }
  }, [mem])

  // Escape closes it, like the other dialogs.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !submitting && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [submitting, onClose])

  const items = order.editableQuantity ? order.items.map((i) => ({ ...i, quantity })) : order.items
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const address = addresses[choice] ?? ''
  const setAddress = (value) => setAddresses((prev) => ({ ...prev, [choice]: value }))
  const pick = (key) => {
    setChoice(key)
    setErrors((e) => ({ ...e, address: undefined, choice: undefined }))
    if (key === OTHER) setTimeout(() => addressRef.current?.focus(), 0)
  }

  const validate = () => {
    const next = {}
    if (address.trim().length < 5) next.address = 'Enter the delivery address'
    if (!PHONE_RE.test(phone.replace(/[\s-]/g, ''))) next.phone = 'Enter a valid Indian phone number'
    if (order.editableQuantity && !(Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QTY)) next.quantity = 'Quantity must be at least 1'
    return next
  }

  const submit = async (e) => {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    setFormError('')
    if (Object.keys(found).length) return
    setSubmitting(true)
    try {
      const data = await apiFetch('/api/materials/orders', {
        method: 'POST',
        body: JSON.stringify({
          supplierId: order.shopId,
          items: items.map((i) => ({ supplierMaterialId: i.id, quantity: i.quantity })),
          delivery: {
            projectId: choice === OTHER ? undefined : choice,
            address: address.trim(),
            phone: phone.trim(),
            note: note.trim() || undefined,
          },
        }),
      })
      mem.lastDelivery = { choice, address: address.trim(), phone: phone.trim() }
      onPlaced(data, items)
    } catch (err) {
      const f = err.errors || {}
      setErrors({
        address: f['delivery.address'],
        phone: f['delivery.phone'],
        note: f['delivery.note'],
        choice: f['delivery.projectId'],
        quantity: f['items.0.quantity'],
      })
      setFormError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => !submitting && onClose()}
        className="fixed inset-0 z-[60] bg-black/50"
      />
      <motion.form
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 12 }}
        transition={{ duration: 0.18 }}
        onSubmit={submit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        className="app-pop fixed inset-x-0 bottom-0 z-[70] mx-auto flex max-h-[92svh] w-full max-w-lg flex-col overflow-hidden sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[94vw] sm:-translate-x-1/2 sm:-translate-y-1/2"
      >
        <div className="flex items-center justify-between border-b border-[var(--app-line)] px-5 py-3.5">
          <p id="checkout-title" className="text-[15px] font-semibold text-ink">Confirm your order</p>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="Close" className={buttonClass('ghost', 'sm', 'w-8 px-0!')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4"><path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {formError && <p role="alert" className="rounded-lg bg-red-400/10 px-3 py-2 text-[13px] text-red-400">{formError}</p>}

          {/* What is being ordered */}
          <div className="rounded-xl border border-[var(--app-line)] bg-navy-950/40 p-3.5">
            <p className="text-[13px] font-semibold text-ink" data-no-translate>{order.shopName}</p>
            <ul className="mt-2 space-y-1.5">
              {items.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 text-[13px]">
                  <span className="min-w-0 text-ink/75">
                    <span className="block truncate" data-no-translate>{i.name}</span>
                    <span className="text-xs text-ink/45">{formatINR(i.price)} / {i.unit}</span>
                  </span>
                  {order.editableQuantity ? (
                    <span className="flex shrink-0 items-center gap-1.5">
                      <button type="button" onClick={() => setQuantity((q) => Math.max(1, (Number(q) || 1) - 1))} aria-label="Decrease quantity" className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--app-line-strong)] text-ink/70 hover:border-gold-500/50 hover:text-ink">−</button>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        max={MAX_QTY}
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value === '' ? '' : Math.floor(Number(e.target.value)))}
                        aria-label="Quantity"
                        aria-invalid={Boolean(errors.quantity)}
                        className="h-7 w-16 rounded-md border border-[var(--app-line-strong)] bg-navy-900 text-center text-[13px] text-ink outline-none focus:border-gold-500"
                      />
                      <button type="button" onClick={() => setQuantity((q) => Math.min(MAX_QTY, (Number(q) || 0) + 1))} aria-label="Increase quantity" className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--app-line-strong)] text-ink/70 hover:border-gold-500/50 hover:text-ink">+</button>
                    </span>
                  ) : (
                    <span className="shrink-0 text-ink/70">× {i.quantity}</span>
                  )}
                </li>
              ))}
            </ul>
            {errors.quantity && <p className="mt-1.5 text-xs text-red-400">{errors.quantity}</p>}
            <div className="mt-2.5 flex items-center justify-between border-t border-[var(--app-line)] pt-2.5 text-[13px]">
              <span className="text-ink/55">Total</span>
              <span className="font-semibold text-ink">{formatINR(total)}</span>
            </div>
          </div>

          {/* Where it goes */}
          <fieldset>
            <legend className="mb-1.5 block text-[13px] font-medium text-ink/80">Deliver to</legend>
            {projects === null ? (
              <div className="flex h-10 items-center"><Spinner className="h-4 w-4 text-ink/40" /></div>
            ) : (
              projects.length > 0 && (
                <div className="mb-3 space-y-1.5" role="radiogroup" aria-label="Deliver to">
                  {[...projects.map((p) => ({ key: p.id, title: p.name, sub: projectAddress(p), user: true })), { key: OTHER, title: 'Another address', sub: null }].map((o) => (
                    <button
                      key={o.key}
                      type="button"
                      role="radio"
                      aria-checked={choice === o.key}
                      onClick={() => pick(o.key)}
                      className={cx(
                        'flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors',
                        choice === o.key ? 'border-gold-500/60 bg-gold-500/[0.07]' : 'border-[var(--app-line-strong)] hover:border-gold-500/30',
                      )}
                    >
                      <span className={cx('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border', choice === o.key ? 'border-gold-500' : 'border-ink/30')}>
                        {choice === o.key && <span className="h-2 w-2 rounded-full bg-gold-500" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-medium text-ink" {...(o.user && { 'data-no-translate': true })}>{o.title}</span>
                        {o.sub && <span className="block truncate text-xs text-ink/50" data-no-translate>{o.sub}</span>}
                      </span>
                    </button>
                  ))}
                  {errors.choice && <p className="text-xs text-red-400">{errors.choice}</p>}
                </div>
              )
            )}
            <label htmlFor="checkout-address" className="mb-1.5 block text-[13px] font-medium text-ink/80">Delivery address</label>
            <textarea
              id="checkout-address"
              ref={addressRef}
              rows={2}
              maxLength={300}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House or plot number, street, area, town and PIN code"
              aria-invalid={Boolean(errors.address)}
              aria-describedby={errors.address ? 'checkout-address-error' : undefined}
              className={textareaClass(errors.address)}
            />
            {errors.address && <p id="checkout-address-error" className="mt-1.5 text-xs text-red-400">{errors.address}</p>}
          </fieldset>

          <FormField
            variant="app"
            id="checkout-phone"
            label="Phone for delivery"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={16}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            error={errors.phone}
            hint="The shop calls this number to arrange delivery."
          />

          <div>
            <label htmlFor="checkout-note" className="mb-1.5 block text-[13px] font-medium text-ink/80">Note for the shop (optional)</label>
            <textarea
              id="checkout-note"
              rows={2}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Call before coming. Unload near the back gate."
              aria-invalid={Boolean(errors.note)}
              className={textareaClass(errors.note)}
            />
            {errors.note && <p className="mt-1.5 text-xs text-red-400">{errors.note}</p>}
          </div>

          <p className="text-xs leading-relaxed text-ink/50">
            No payment is taken in Sankalp. The shop sees this address and phone number, and contacts you to agree on payment and delivery time.
          </p>
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--app-line)] bg-navy-950/40 px-5 py-3">
          <Button variant="ghost" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={submitting || projects === null}>
            {submitting && <Spinner className="h-4 w-4" />}
            Send order
          </Button>
        </div>
      </motion.form>
    </>
  )
}
