import { cx } from '../app/ui.jsx'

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

/** Where an order stands, as a coloured pill. */
export function OrderStatus({ status, audience = 'buyer', className = '' }) {
  return (
    <span className={cx('inline-flex rounded-full px-2.5 py-1 text-xs font-medium', TONE[status] ?? 'bg-ink/10 text-ink/70', className)}>
      {LABEL[audience]?.[status] ?? status}
    </span>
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
