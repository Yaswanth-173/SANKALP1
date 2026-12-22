import { useState } from 'react'
import { apiFetch } from '../../utils/api.js'
import { buttonClass, cx } from '../app/ui.jsx'
import Spinner from '../Spinner.jsx'

const TONE = {
  placed: 'bg-amber-400/10 text-amber-300',
  confirmed: 'bg-sky-400/10 text-sky-300',
  delivered: 'bg-emerald-400/10 text-emerald-300',
  cancelled: 'bg-red-400/10 text-red-300',
}
// A new order reads differently to the person who placed it and to the shop.
const LABEL = {
  buyer: { placed: 'Waiting for the shop', confirmed: 'Confirmed', delivered: 'Delivered', cancelled: 'Cancelled' },
  shop: { placed: 'New', confirmed: 'Confirmed', delivered: 'Delivered', cancelled: 'Cancelled' },
}
// Who cancelled, when the order says (older orders don't).
const CANCELLED_BY = {
  buyer: { customer: 'Cancelled by you', supplier: 'Cancelled by the shop' },
  shop: { customer: 'Cancelled by customer' },
}

/** Where an order stands, as a coloured pill. */
export function OrderStatus({ status, cancelledBy = null, audience = 'buyer', className = '' }) {
  const label = (status === 'cancelled' && CANCELLED_BY[audience]?.[cancelledBy]) || LABEL[audience]?.[status] || status
  return (
    <span className={cx('inline-flex rounded-full px-2.5 py-1 text-xs font-medium', TONE[status] ?? 'bg-ink/10 text-ink/70', className)}>
      {label}
    </span>
  )
}

/**
 * Lets the buyer cancel an order the shop hasn't confirmed yet, after a
 * second tap. If the shop got there first the server refuses and
 * `onRefused` gets its reason, so the page can show the real status.
 */
export function CancelOrder({ order, onCancelled, onRefused }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (order.status !== 'placed') return null

  const cancel = async () => {
    setBusy(true)
    setError('')
    try {
      const res = await apiFetch(`/api/materials/orders/${order.id}/cancel`, { method: 'POST' })
      onCancelled(res.order)
    } catch (err) {
      if (err.status === 409 || err.status === 404) onRefused(err.message)
      else setError(err.message)
      setBusy(false)
    }
  }

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={buttonClass('danger', 'sm')}>
        Cancel order
      </button>
    )
  }
  return (
    <div className="mt-2.5 basis-full rounded-lg border border-red-400/25 bg-red-400/[0.06] p-3" role="group" aria-label="Cancel this order">
      <p className="text-[13px] text-ink/80">
        {order.isSample ? 'Cancel this order?' : 'Cancel this order? The shop will be told right away.'}
      </p>
      {error && <p className="mt-1.5 text-xs text-red-400" role="alert">{error}</p>}
      <div className="mt-2.5 flex flex-wrap gap-2">
        <button type="button" onClick={cancel} disabled={busy} className={buttonClass('danger', 'sm')}>
          {busy && <Spinner className="h-3.5 w-3.5" />}
          Yes, cancel order
        </button>
        <button type="button" onClick={() => { setAsking(false); setError('') }} disabled={busy} className={buttonClass('ghost', 'sm')}>
          Keep order
        </button>
      </div>
    </div>
  )
}

/** Opens the address in the phone's maps app (just a link; nothing is sent anywhere until it's tapped). */
const mapsLink = (address) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`

/**
 * Where an order goes. The shop sees the phone number to call and a maps link;
 * the buyer sees what they entered. Names, addresses and notes are what people
 * typed, so they are never translated.
 */
export function OrderDelivery({ delivery, forShop = false, className = '' }) {
  if (!delivery) return null
  return (
    <div className={cx('rounded-lg bg-navy-950/50 p-3 text-[13px]', className)}>
      <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-ink/40">Deliver to</p>
      {delivery.projectName && <p className="mt-1 font-medium text-ink" data-no-translate>{delivery.projectName}</p>}
      <p className={cx('whitespace-pre-line text-ink/75', !delivery.projectName && 'mt-1')} data-no-translate>{delivery.address}</p>
      {forShop ? (
        <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
          <a href={`tel:${delivery.phone}`} className="text-gold-400 hover:text-gold-300">{delivery.phone}</a>
          <a href={mapsLink(delivery.address)} target="_blank" rel="noreferrer" className="text-gold-400 hover:text-gold-300">Open in Maps</a>
        </p>
      ) : (
        <p className="mt-1 text-xs text-ink/50">{delivery.phone}</p>
      )}
      {delivery.note && (
        <p className="mt-2 border-l-2 border-gold-500/40 pl-2 text-xs text-ink/65" data-no-translate>{delivery.note}</p>
      )}
    </div>
  )
}
