import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'framer-motion'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import Spinner from '../components/Spinner.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { apiFetch } from '../utils/api.js'
import { supplierNavItems } from '../utils/supervisorNav.js'
import { appLocale } from '../i18n/locale.js'
import { OrderDelivery, OrderStatus } from '../components/materials/OrderBits.jsx'

const STOCK_LABEL = {
  IN_STOCK: 'In stock',
  LIMITED: 'Limited',
  OUT_OF_STOCK: 'Out of stock',
  ON_REQUEST: 'On request',
  UNKNOWN: 'Not set',
}
const ACTION_LABEL = { confirmed: 'Confirm', delivered: 'Mark delivered', cancelled: 'Cancel' }
const rupees = (n) => (n == null ? '—' : `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`)
const when = (d) => new Date(d).toLocaleString(appLocale(), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

const inputClass =
  'w-full rounded-lg border border-ink/15 bg-navy-900/60 px-3 py-2 text-sm text-ink outline-none placeholder:text-ink/30 focus:border-gold-500/60'
const card = 'rounded-2xl border border-ink/10 bg-navy-900/50 p-5'

function Notice({ tone = 'ok', children }) {
  if (!children) return null
  const cls = tone === 'ok' ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200' : 'border-red-400/30 bg-red-400/10 text-red-300'
  return <p role={tone === 'ok' ? 'status' : 'alert'} className={`rounded-lg border px-3 py-2 text-sm ${cls}`}>{children}</p>
}

/* ---------------- Overview: ID, listing and editable contact/delivery details ---------------- */

function Overview({ supplier, onSaved }) {
  const { user } = useAuth()
  const [counts, setCounts] = useState(null)
  const [materialCount, setMaterialCount] = useState(null)
  const [form, setForm] = useState(() => ({
    phone: supplier.phone ?? '',
    whatsapp: supplier.whatsapp ?? '',
    supplierType: supplier.supplierType ?? '',
    description: supplier.description ?? '',
    deliveryAvailable: Boolean(supplier.deliveryAvailable),
    deliveryRadiusKm: supplier.deliveryRadiusKm ?? '',
    minimumOrderValue: supplier.minimumOrderValue ?? '',
  }))
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState({ ok: '', err: '' })

  useEffect(() => {
    apiFetch('/api/suppliers/mine/orders').then((d) => setCounts(d.counts)).catch(() => {})
    apiFetch('/api/suppliers/mine/materials').then((d) => setMaterialCount(d.materials.length)).catch(() => {})
  }, [])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMsg({ ok: '', err: '' })
    try {
      const data = await apiFetch('/api/suppliers/mine', {
        method: 'PATCH',
        body: JSON.stringify({ ...form, deliveryRadiusKm: form.deliveryAvailable ? form.deliveryRadiusKm : '' }),
      })
      onSaved(data.supplier)
      setMsg({ ok: data.message ?? 'Saved', err: '' })
    } catch (err) {
      setMsg({ ok: '', err: err.message })
    } finally {
      setSaving(false)
    }
  }

  const loc = supplier.location ?? {}
  const tiles = [
    { label: 'New orders', value: counts?.placed, to: '/supplier/orders' },
    { label: 'Confirmed', value: counts?.confirmed, to: '/supplier/orders' },
    { label: 'Delivered', value: counts?.delivered, to: '/supplier/orders' },
    { label: 'Materials listed', value: materialCount, to: '/supplier/materials' },
  ]

  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
      <div className="flex flex-col gap-5">
        <div className={`${card} border-gold-500/25 bg-gold-500/5`}>
          <p className="text-xs uppercase tracking-wider text-ink/50">Your Sankalp ID</p>
          <p className="mt-1 font-mono text-2xl font-bold text-gold-400">{user?.partnerId}</p>
          <p className="mt-2 font-display text-lg font-semibold text-ink">{supplier.businessName}</p>
          <p className="mt-1 text-sm text-ink/60">
            {[loc.address, loc.city, loc.district, loc.state, loc.pincode].filter(Boolean).join(', ') || 'No address'}
          </p>
          <p className="mt-3 inline-flex rounded-full bg-emerald-400/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
            Approved by the Sankalp admin · visible to homeowners
          </p>
          <p className="mt-3 text-xs text-ink/45">Business name, GSTIN and location were checked by the admin. Email the admin to change them.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {tiles.map((t) => (
            <Link key={t.label} to={t.to} className={`${card} p-4 transition-colors hover:border-gold-500/30`}>
              <p className="text-xs text-ink/50">{t.label}</p>
              <p className="mt-1 font-display text-2xl font-semibold text-ink">{t.value ?? '…'}</p>
            </Link>
          ))}
        </div>
      </div>

      <form onSubmit={save} className={`${card} flex flex-col gap-4`}>
        <div>
          <h2 className="font-display text-base font-semibold text-ink">Listing details</h2>
          <p className="text-xs text-ink/50">Homeowners see these on your supplier page.</p>
        </div>
        <Notice>{msg.ok}</Notice>
        <Notice tone="err">{msg.err}</Notice>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-ink/60">Phone<input className={`${inputClass} mt-1`} value={form.phone} onChange={set('phone')} inputMode="tel" /></label>
          <label className="text-xs text-ink/60">WhatsApp<input className={`${inputClass} mt-1`} value={form.whatsapp} onChange={set('whatsapp')} inputMode="tel" /></label>
          <label className="text-xs text-ink/60 sm:col-span-2">What you sell<input className={`${inputClass} mt-1`} value={form.supplierType} onChange={set('supplierType')} placeholder="e.g. Cement, Steel, Bricks" /></label>
          <label className="text-xs text-ink/60 sm:col-span-2">About your business<textarea rows={3} className={`${inputClass} mt-1`} value={form.description} onChange={set('description')} maxLength={2000} /></label>
          <label className="text-xs text-ink/60">Minimum order (₹, optional)<input type="number" min="0" className={`${inputClass} mt-1`} value={form.minimumOrderValue} onChange={set('minimumOrderValue')} /></label>
          <div className="flex flex-col justify-end gap-2">
            <label className="flex items-center gap-2 text-sm text-ink/70">
              <input type="checkbox" checked={form.deliveryAvailable} onChange={set('deliveryAvailable')} className="h-4 w-4 accent-gold-500" />
              {form.deliveryAvailable ? 'We deliver up to (km)' : 'We deliver'}
            </label>
            {form.deliveryAvailable && (
              <input type="number" min="0" className={inputClass} value={form.deliveryRadiusKm} onChange={set('deliveryRadiusKm')} placeholder="e.g. 15" aria-label="Delivery distance in km" />
            )}
          </div>
        </div>
        <button type="submit" disabled={saving} className="flex items-center justify-center gap-2 self-start rounded-lg bg-gold-500 px-5 py-2 text-sm font-semibold text-charcoal hover:bg-gold-400 disabled:opacity-60">
          {saving && <Spinner className="h-4 w-4" />}
          Save details
        </button>
      </form>
    </div>
  )
}

/* ---------------- Materials: catalog, price and stock ---------------- */

function MaterialRow({ item, onChanged }) {
  const [price, setPrice] = useState(item.price ?? '')
  const [stock, setStock] = useState({ stockStatus: item.stockStatus, quantity: item.quantity ?? '', available: item.available })
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState({ ok: '', err: '' })

  const run = async (kind, fn) => {
    setBusy(kind)
    setMsg({ ok: '', err: '' })
    try {
      const data = await fn()
      setMsg({ ok: data.message ?? 'Saved', err: '' })
      onChanged()
    } catch (err) {
      setMsg({ ok: '', err: err.message })
    } finally {
      setBusy('')
    }
  }

  const savePrice = () =>
    run('price', () => apiFetch(`/api/supplier-materials/${item.id}/price`, { method: 'POST', body: JSON.stringify({ price: Number(price), unit: item.unit }) }))
  const saveStock = () =>
    run('stock', async () => {
      const data = await apiFetch(`/api/supplier-materials/${item.id}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ stockStatus: stock.stockStatus, quantity: stock.quantity === '' ? null : Number(stock.quantity), available: stock.available }),
      })
      // The server sets the label from the count (0 = out of stock, 1-3 = limited).
      if (data.listing?.stockStatus) setStock((s) => ({ ...s, stockStatus: data.listing.stockStatus }))
      return data
    })

  return (
    <div className={`${card} p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium text-ink">{item.productName}</p>
          <p className="text-xs text-ink/45">
            {[item.brand, item.grade, `per ${item.unit}`].filter(Boolean).join(' · ')}
            {item.priceUpdatedAt && ` · price set ${when(item.priceUpdatedAt)}`}
          </p>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-[11px] ${item.available ? 'bg-emerald-400/10 text-emerald-300' : 'bg-ink/10 text-ink/50'}`}>
          {item.available ? 'Listed' : 'Hidden'}
        </span>
      </div>
      <div className="mt-3 space-y-3">
        <div className="flex flex-wrap items-end gap-2">
          <label className="w-40 text-xs text-ink/55">
            Price (₹ per {item.unit})
            <input type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} className={`${inputClass} mt-1`} />
          </label>
          <button type="button" onClick={savePrice} disabled={busy !== '' || price === '' || Number(price) === item.price} className="rounded-lg border border-gold-500/40 px-3 py-2 text-xs font-semibold text-gold-300 hover:bg-gold-500/10 disabled:opacity-40">
            {busy === 'price' ? <Spinner className="h-3.5 w-3.5" /> : 'Save price'}
          </button>
        </div>
        <div className="flex flex-wrap items-end gap-2 border-t border-ink/10 pt-3">
          <label className="w-36 text-xs text-ink/55">
            Stock
            <select value={stock.stockStatus} onChange={(e) => setStock((s) => ({ ...s, stockStatus: e.target.value }))} className={`${inputClass} mt-1`}>
              {Object.entries(STOCK_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="w-28 text-xs text-ink/55">
            Quantity
            <input type="number" min="0" value={stock.quantity} onChange={(e) => setStock((s) => ({ ...s, quantity: e.target.value }))} className={`${inputClass} mt-1`} placeholder="Not tracked" />
          </label>
          <label className="flex items-center gap-1.5 pb-2 text-xs text-ink/60">
            <input type="checkbox" checked={stock.available} onChange={(e) => setStock((s) => ({ ...s, available: e.target.checked }))} className="accent-gold-500" />
            Show to homeowners
          </label>
          <button type="button" onClick={saveStock} disabled={busy !== ''} className="rounded-lg border border-ink/20 px-3 py-2 text-xs font-semibold text-ink/80 hover:bg-ink/5 disabled:opacity-40">
            {busy === 'stock' ? <Spinner className="h-3.5 w-3.5" /> : 'Save stock'}
          </button>
        </div>
      </div>
      {(msg.ok || msg.err) && <p className={`mt-2 text-xs ${msg.err ? 'text-red-300' : 'text-emerald-300'}`}>{msg.err || msg.ok}</p>}
    </div>
  )
}

function Materials() {
  const [items, setItems] = useState(null)
  const [catalog, setCatalog] = useState([])
  const [form, setForm] = useState({ materialId: '', price: '', quantity: '', stockStatus: 'IN_STOCK', minimumOrderQuantity: 1 })
  const [adding, setAdding] = useState(false)
  const [msg, setMsg] = useState({ ok: '', err: '' })

  const reload = useCallback(() => {
    apiFetch('/api/suppliers/mine/materials')
      .then((d) => setItems(d.materials))
      .catch((err) => {
        setItems([])
        setMsg({ ok: '', err: err.message })
      })
  }, [])
  useEffect(() => {
    apiFetch('/api/materials?pageSize=200').then((d) => setCatalog(d.materials)).catch(() => {})
    reload()
  }, [reload])

  const listed = new Set((items ?? []).map((i) => i.materialId))
  const choices = catalog.filter((m) => !listed.has(m.id))

  const add = async (e) => {
    e.preventDefault()
    setMsg({ ok: '', err: '' })
    const material = catalog.find((m) => m.id === form.materialId)
    if (!material) return setMsg({ ok: '', err: 'Choose a material from the list' })
    if (form.price === '') return setMsg({ ok: '', err: 'Enter your price' })
    setAdding(true)
    try {
      const data = await apiFetch('/api/supplier-materials', {
        method: 'POST',
        body: JSON.stringify({
          materialId: material.id,
          productName: material.name,
          brand: material.brand,
          unit: material.unit,
          price: Number(form.price),
          quantity: form.quantity === '' ? undefined : Number(form.quantity),
          stockStatus: form.stockStatus,
          minimumOrderQuantity: Number(form.minimumOrderQuantity) || 1,
        }),
      })
      setForm({ materialId: '', price: '', quantity: '', stockStatus: 'IN_STOCK', minimumOrderQuantity: 1 })
      setMsg({ ok: data.message ?? 'Added', err: '' })
      reload()
    } catch (err) {
      setMsg({ ok: '', err: err.message })
    } finally {
      setAdding(false)
    }
  }

  const unit = catalog.find((m) => m.id === form.materialId)?.unit

  return (
    <div className="mt-6 flex flex-col gap-5">
      <form onSubmit={add} className={`${card} flex flex-col gap-3`}>
        <div>
          <h2 className="font-display text-base font-semibold text-ink">Add a material you sell</h2>
          <p className="text-xs text-ink/50">Pick it from the Sankalp catalog and set your own price. Every price change is kept in the price history homeowners see.</p>
        </div>
        <Notice>{msg.ok}</Notice>
        <Notice tone="err">{msg.err}</Notice>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-end">
          <label className="text-xs text-ink/55">
            Material
            <select value={form.materialId} onChange={(e) => setForm((f) => ({ ...f, materialId: e.target.value }))} className={`${inputClass} mt-1`}>
              <option value="">Choose…</option>
              {choices.map((m) => (
                <option key={m.id} value={m.id}>{m.name}{m.category ? ` (${m.category})` : ''}</option>
              ))}
            </select>
          </label>
          <label className="text-xs text-ink/55">
            Price (₹{unit ? ` per ${unit}` : ''})
            <input type="number" min="0" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} className={`${inputClass} mt-1`} />
          </label>
          <label className="text-xs text-ink/55">
            Stock
            <select value={form.stockStatus} onChange={(e) => setForm((f) => ({ ...f, stockStatus: e.target.value }))} className={`${inputClass} mt-1`}>
              {Object.entries(STOCK_LABEL).filter(([k]) => k !== 'UNKNOWN').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="text-xs text-ink/55">
            Quantity (optional)
            <input type="number" min="0" value={form.quantity} onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))} className={`${inputClass} mt-1`} placeholder="Not tracked" />
          </label>
          <button type="submit" disabled={adding} className="flex items-center justify-center gap-2 rounded-lg bg-gold-500 px-5 py-2 text-sm font-semibold text-charcoal hover:bg-gold-400 disabled:opacity-60">
            {adding && <Spinner className="h-4 w-4" />}
            Add
          </button>
        </div>
      </form>

      {items === null ? (
        <div className="flex justify-center py-10"><Spinner className="h-6 w-6 text-ink/40" /></div>
      ) : items.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink/45">You haven't listed any materials yet. Add your first one above.</p>
      ) : (
        <>
          <p className="mb-3 text-xs text-ink/50">When you enter a quantity, the stock label follows it: 0 shows as Out of stock, 1 to 3 as Limited.</p>
          <div className="grid gap-3 xl:grid-cols-2">
            {items.map((item) => <MaterialRow key={item.id} item={item} onChanged={reload} />)}
          </div>
        </>
      )}
    </div>
  )
}

/* ---------------- Orders ---------------- */

function Orders() {
  const [filter, setFilter] = useState('')
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState({ ok: '', err: '' })

  const reload = useCallback(() => {
    apiFetch(`/api/suppliers/mine/orders${filter ? `?status=${filter}` : ''}`)
      .then(setData)
      .catch((err) => {
        setData({ orders: [], counts: {} })
        setMsg({ ok: '', err: err.message })
      })
  }, [filter])
  useEffect(() => {
    reload()
  }, [reload])

  const move = async (order, status) => {
    if (status === 'cancelled' && !window.confirm(`Cancel order ${order.displayId}? Tracked stock is put back.`)) return
    setBusy(`${order.id}:${status}`)
    setMsg({ ok: '', err: '' })
    try {
      const res = await apiFetch(`/api/suppliers/mine/orders/${order.id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })
      setMsg({ ok: res.message ?? 'Updated', err: '' })
      reload()
    } catch (err) {
      setMsg({ ok: '', err: err.message })
      // The customer may have cancelled meanwhile: show the real status.
      if (err.status === 409) reload()
    } finally {
      setBusy('')
    }
  }

  const counts = data?.counts ?? {}
  const tabs = [
    { key: '', label: 'All' },
    { key: 'placed', label: `New (${counts.placed ?? 0})` },
    { key: 'confirmed', label: `Confirmed (${counts.confirmed ?? 0})` },
    { key: 'delivered', label: `Delivered (${counts.delivered ?? 0})` },
    { key: 'cancelled', label: `Cancelled (${counts.cancelled ?? 0})` },
  ]

  return (
    <div className="mt-6 flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.key} type="button" onClick={() => setFilter(t.key)} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${filter === t.key ? 'border-gold-500/50 bg-gold-500/15 text-gold-300' : 'border-ink/15 text-ink/60 hover:text-ink'}`}>
            {t.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-ink/45">Orders are requests. No payment goes through Sankalp: agree on payment and delivery with the customer directly.</p>
      <Notice>{msg.ok}</Notice>
      <Notice tone="err">{msg.err}</Notice>

      {data === null ? (
        <div className="flex justify-center py-10"><Spinner className="h-6 w-6 text-ink/40" /></div>
      ) : data.orders.length === 0 ? (
        <p className="py-10 text-center text-sm text-ink/45">{filter ? 'No orders with this status.' : 'No orders yet. They appear here when homeowners order your materials.'}</p>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {data.orders.map((o) => (
            <motion.div key={o.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`${card} p-4`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-sm font-semibold text-ink">{o.displayId}</p>
                  <p className="text-xs text-ink/45">{when(o.createdAt)}</p>
                </div>
                <OrderStatus status={o.status} cancelledBy={o.cancelledBy} audience="shop" />
              </div>
              {o.customer && (
                <div className="mt-3 rounded-lg bg-navy-950/50 p-3 text-sm">
                  <p className="font-medium text-ink">{o.customer.name}</p>
                  <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs">
                    {o.customer.phone && <a href={`tel:${o.customer.phone}`} className="text-gold-400 hover:text-gold-300">{o.customer.phone}</a>}
                    <a href={`mailto:${o.customer.email}`} className="break-all text-gold-400 hover:text-gold-300">{o.customer.email}</a>
                  </p>
                </div>
              )}
              {o.delivery ? (
                <OrderDelivery delivery={o.delivery} forShop className="mt-2" />
              ) : (
                <p className="mt-2 text-xs text-ink/45">No delivery address on this order. Call or email the customer to ask.</p>
              )}
              <ul className="mt-3 divide-y divide-ink/5 text-sm">
                {o.items.map((it, i) => (
                  <li key={i} className="flex justify-between gap-3 py-1.5">
                    <span className="text-ink/80">{it.productName} <span className="text-ink/40">× {it.quantity} {it.unit}</span></span>
                    <span className="shrink-0 text-ink/70">{rupees(it.unitPrice * it.quantity)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex items-center justify-between border-t border-ink/10 pt-2 text-sm">
                <span className="text-ink/50">Total</span>
                <span className="font-semibold text-ink">{rupees(o.totalAmount)}</span>
              </div>
              {o.nextStatuses.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {o.nextStatuses.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => move(o, s)}
                      disabled={busy !== ''}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                        s === 'cancelled' ? 'border border-red-400/30 text-red-300 hover:bg-red-400/10' : 'bg-gold-500 text-charcoal hover:bg-gold-400'
                      }`}
                    >
                      {busy === `${o.id}:${s}` && <Spinner className="h-3 w-3" />}
                      {ACTION_LABEL[s]}
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------------- Page ---------------- */

const SECTIONS = {
  overview: { title: 'Supplier portal', subtitle: 'Your listing, orders and stock at a glance.' },
  materials: { title: 'Materials & prices', subtitle: 'What you sell, your prices and your stock.' },
  orders: { title: 'Orders', subtitle: 'Order requests from homeowners.' },
}

function SupplierPortalPage({ section = 'overview' }) {
  const [supplier, setSupplier] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    apiFetch('/api/suppliers/mine')
      .then((d) => setSupplier(d.supplier))
      .catch((err) => setError(err.message))
  }, [])

  const meta = SECTIONS[section] ?? SECTIONS.overview

  return (
    <DashboardShell sidebarProps={{ navItems: supplierNavItems }}>
      {({ onMenuClick }) => (
        <>
          <DashboardHeader onMenuClick={onMenuClick} title={meta.title} subtitle={meta.subtitle} />
          {error ? (
            <p className="mt-6 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-300">{error}</p>
          ) : !supplier ? (
            <div className="mt-16 flex justify-center"><Spinner className="h-6 w-6 text-ink/40" /></div>
          ) : section === 'materials' ? (
            <Materials />
          ) : section === 'orders' ? (
            <Orders />
          ) : (
            <Overview supplier={supplier} onSaved={setSupplier} />
          )}
        </>
      )}
    </DashboardShell>
  )
}

export default SupplierPortalPage
