import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import Spinner from '../components/Spinner.jsx'
import CartDrawer from '../components/materials/CartDrawer.jsx'
import CheckoutDialog from '../components/materials/CheckoutDialog.jsx'
import ProductImage from '../components/materials/ProductImage.jsx'
import { CartIcon, SearchIcon, CheckCircleIcon, LocationIcon, StarIcon, TruckIcon } from '../components/materials/materialIcons.jsx'
import { apiFetch } from '../utils/api.js'
import { Badge, Button } from '../components/app/ui.jsx'
import { appLocale } from '../i18n/locale.js'
import { TruckRoad } from '../components/home/homeFx.jsx'

function formatPrice(n) {
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

// Every figure on this page comes from the API. Review counts are real
// reviews, stock is what the supplier reported (or "unknown"), price history
// is the stored price record, and delivery charges are never guessed.
const STOCK_BADGE = {
  in_stock: { text: 'In stock', cls: 'bg-emerald-500/10 text-emerald-300' },
  low_stock: { text: 'Low stock', cls: 'bg-amber-500/10 text-amber-300' },
  out_of_stock: { text: 'Out of stock', cls: 'bg-red-500/10 text-red-300' },
  on_request: { text: 'On request', cls: 'bg-sky-500/10 text-sky-300' },
  unknown: { text: 'Stock not reported', cls: 'bg-ink/10 text-ink/55' },
}
const STOCK_FROM_API = { IN_STOCK: 'in_stock', LIMITED: 'low_stock', OUT_OF_STOCK: 'out_of_stock', ON_REQUEST: 'on_request', UNKNOWN: 'unknown' }

function deliveryDaysFor(hours) {
  if (hours == null) return null
  if (hours <= 24) return '1 day'
  if (hours <= 48) return '1-2 days'
  if (hours <= 72) return '2-3 days'
  return '3-4 days'
}

// The supplier record stores a delivery radius (km), not a delivery-time
// estimate — this derives a rough day estimate from that radius purely for
// this page's existing "Delivery: 1-2 days" display, rather than storing a
// second, easily-inconsistent ETA field on the backend.
function etaHoursFromRadius(radiusKm) {
  if (radiusKm == null) return null
  if (radiusKm <= 10) return 24
  if (radiusKm <= 25) return 48
  if (radiusKm <= 50) return 72
  return 96
}

// Maps a /api/materials/search result card (material + supplier + location +
// inventory + price) onto this page's existing flat "listing" shape, so the
// rest of this file's filtering/sorting/rendering logic didn't need a rewrite.
function mapResultToListing(r) {
  const stockStatus = STOCK_FROM_API[r.inventory.stockStatus] ?? 'unknown'
  return {
    reviewCount: r.supplier.reviewCount ?? 0,
    isVerified: r.supplier.verificationStatus === 'verified',
    isSample: Boolean(r.supplier.isSample || r.price?.isSample),
    id: r.supplierMaterialId,
    name: r.productName || r.material.name,
    unit: r.price?.unit || r.material.unit,
    price: r.price?.price ?? 0,
    imageUrl: r.material.imageUrl,
    stockStatus,
    brand: r.brand || 'Generic',
    shopId: r.supplier.id,
    shopName: r.supplier.businessName,
    shopAddress: r.location.address,
    shopCategory: r.supplier.supplierType || 'Materials',
    shopLocation: r.location.city,
    shopRating: r.supplier.rating,
    shopDistanceKm: r.distanceKm,
    shopDeliveryAvailable: r.supplier.deliveryAvailable,
    shopDeliveryEtaHours: etaHoursFromRadius(r.supplier.deliveryRadiusKm),
  }
}

const shortDate = (d) => new Date(d).toLocaleDateString(appLocale(), { day: 'numeric', month: 'short' })

// Real recorded prices for this listing (each supplier price change is kept).
function PriceHistoryChart({ listing }) {
  const [history, setHistory] = useState({ status: 'loading', points: [] })

  useEffect(() => {
    let cancelled = false
    setHistory({ status: 'loading', points: [] })
    apiFetch(`/api/materials/listings/${listing.id}/price-history`)
      .then((d) => !cancelled && setHistory({ status: 'ready', points: d.points }))
      .catch(() => !cancelled && setHistory({ status: 'error', points: [] }))
    return () => {
      cancelled = true
    }
  }, [listing.id])

  const title = <p className="text-xs font-medium uppercase tracking-wider text-ink/40">Price history</p>
  if (history.status === 'loading') return <div>{title}<div className="mt-3 flex justify-center"><Spinner className="h-4 w-4 text-ink/40" /></div></div>
  if (history.status === 'error') return <div>{title}<p className="mt-2 text-xs text-ink/45">Couldn't load price history.</p></div>
  if (history.points.length < 2) {
    return (
      <div>
        {title}
        <p className="mt-2 text-xs text-ink/50">
          Only one price recorded so far{history.points[0] ? ` (${formatPrice(history.points[0].price)} since ${shortDate(history.points[0].validFrom)})` : ''}. A trend appears once the supplier updates their price.
        </p>
      </div>
    )
  }
  return <PriceHistoryLine title={title} data={history.points.map((p) => ({ month: shortDate(p.validFrom), price: p.price }))} />
}

function PriceHistoryLine({ title, data }) {
  const [hoverIdx, setHoverIdx] = useState(null)
  const width = 240
  const height = 90
  const padX = 8
  const padY = 12
  const prices = data.map((d) => d.price)
  const lo = Math.min(...prices)
  const hi = Math.max(...prices)
  const range = hi - lo || 1
  const points = data.map((d, i) => {
    const x = padX + (i / (data.length - 1)) * (width - padX * 2)
    const y = padY + (1 - (d.price - lo) / range) * (height - padY * 2)
    return { x, y, ...d }
  })
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - padY} L ${points[0].x.toFixed(1)} ${height - padY} Z`

  return (
    <div>
      {title}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mt-2 w-full"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="price-history-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#eab424" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#eab424" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#price-history-fill)" />
        <path d={linePath} fill="none" stroke="#eab424" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={hoverIdx === i ? 3.5 : 2} fill="#eab424" />
            <rect
              x={p.x - (width / data.length) / 2}
              y={0}
              width={width / data.length}
              height={height}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          </g>
        ))}
        {hoverIdx !== null && (
          <line x1={points[hoverIdx].x} y1={padY} x2={points[hoverIdx].x} y2={height - padY} stroke="#eab424" strokeOpacity="0.35" strokeWidth="1" />
        )}
      </svg>
      <div className="flex justify-between text-[10px] text-ink/35">
        {data.map((d, i) => (
          <span key={i}>{d.month}</span>
        ))}
      </div>
      {hoverIdx !== null && (
        <p className="mt-1 text-center text-xs text-ink/60">{data[hoverIdx].month}: <span className="font-semibold text-gold-300">{formatPrice(data[hoverIdx].price)}</span></p>
      )}
      <p className="mt-1 text-center text-[10px] text-ink/30">This supplier's recorded prices</p>
    </div>
  )
}

function ToggleSwitch({ checked, onChange, label }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2 text-sm text-ink/70">
      {label}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200 ${checked ? 'bg-gold-500' : 'bg-ink/15'}`}
      >
        <span className={`absolute left-0 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
      </button>
    </label>
  )
}

const SORT_OPTIONS = [
  { value: 'lowestPrice', label: 'Lowest price' },
  { value: 'highestRated', label: 'Highest rated' },
  { value: 'fastestDelivery', label: 'Fastest delivery' },
  { value: 'bestValue', label: 'Best value' },
]

const MAX_COMPARE = 4

function CostComparisonPage() {
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [queryInput, setQueryInput] = useState('')
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [locationFilter, setLocationFilter] = useState('all')
  const [brandFilters, setBrandFilters] = useState(new Set())
  const [supplierFilter, setSupplierFilter] = useState('all')
  const [minRating, setMinRating] = useState(0)
  const [maxPrice, setMaxPrice] = useState(null)
  const [inStockOnly, setInStockOnly] = useState(false)
  const [deliveryOnly, setDeliveryOnly] = useState(false)
  const [sortBy, setSortBy] = useState('lowestPrice')
  const [viewMode, setViewMode] = useState('table') // 'table' | 'grid'
  const [compareIds, setCompareIds] = useState(new Set())
  const [showCompareModal, setShowCompareModal] = useState(false)
  const [viewListing, setViewListing] = useState(null)
  const [wishlist, setWishlist] = useState(new Set())
  const [calcListingId, setCalcListingId] = useState(null)
  const [calcQuantity, setCalcQuantity] = useState(1)

  const [cart, setCart] = useState({})
  const [cartOpen, setCartOpen] = useState(false)
  // The order being confirmed (shop, items, delivery address), or null.
  const [checkout, setCheckout] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    ;(async () => {
      try {
        const data = await apiFetch('/api/materials/search?radiusKm=all&pageSize=200')
        setListings(data.results.map(mapResultToListing))
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const listingById = useMemo(() => new Map(listings.map((l) => [l.id, l])), [listings])

  const categories = useMemo(() => [...new Set(listings.map((l) => l.shopCategory))].sort(), [listings])
  const locations = useMemo(() => [...new Set(listings.map((l) => l.shopLocation))].sort(), [listings])
  const priceCeil = useMemo(() => Math.max(100, ...listings.map((l) => l.price)), [listings])
  const effectiveMaxPrice = maxPrice ?? priceCeil

  // Search + category + location narrow down the "context" — brand and
  // supplier options are derived from what's actually in that context, so
  // the dropdowns never offer choices that would return zero results.
  const contextListings = useMemo(() => {
    const q = query.trim().toLowerCase()
    return listings.filter((l) => {
      if (q && !l.name.toLowerCase().includes(q) && !l.shopCategory.toLowerCase().includes(q) && !l.shopName.toLowerCase().includes(q)) return false
      if (categoryFilter !== 'all' && l.shopCategory !== categoryFilter) return false
      if (locationFilter !== 'all' && l.shopLocation !== locationFilter) return false
      return true
    })
  }, [listings, query, categoryFilter, locationFilter])

  const brands = useMemo(() => [...new Set(contextListings.map((l) => l.brand))].sort(), [contextListings])
  const suppliers = useMemo(() => [...new Set(contextListings.map((l) => l.shopName))].sort(), [contextListings])

  const filteredListings = useMemo(() => {
    let result = contextListings.filter((l) => {
      if (brandFilters.size > 0 && !brandFilters.has(l.brand)) return false
      if (supplierFilter !== 'all' && l.shopName !== supplierFilter) return false
      if (minRating > 0 && (l.shopRating ?? 0) < minRating) return false
      if (l.price > effectiveMaxPrice) return false
      if (inStockOnly && !['in_stock', 'low_stock'].includes(l.stockStatus)) return false
      if (deliveryOnly && !l.shopDeliveryAvailable) return false
      return true
    })

    result = [...result].sort((a, b) => {
      if (sortBy === 'lowestPrice') return a.price - b.price
      if (sortBy === 'highestRated') return (b.shopRating ?? 0) - (a.shopRating ?? 0)
      if (sortBy === 'fastestDelivery') {
        if (a.shopDeliveryAvailable !== b.shopDeliveryAvailable) return a.shopDeliveryAvailable ? -1 : 1
        return (a.shopDeliveryEtaHours ?? 999) - (b.shopDeliveryEtaHours ?? 999)
      }
      const scoreA = (a.shopRating ?? 3.5) / a.price
      const scoreB = (b.shopRating ?? 3.5) / b.price
      return scoreB - scoreA
    })
    return result
  }, [contextListings, brandFilters, supplierFilter, minRating, effectiveMaxPrice, inStockOnly, deliveryOnly, sortBy])

  // Cheapest price for each material (same name and unit) among the listings
  // currently shown, so the table can mark it. Marked only when at least one
  // other supplier charges more for the same thing.
  const lowestByName = useMemo(() => {
    const out = {}
    for (const l of filteredListings) {
      const k = `${l.name}|${l.unit}`
      if (!out[k]) out[k] = { price: l.price, max: l.price, count: 0 }
      out[k].count += 1
      if (l.price < out[k].price) out[k].price = l.price
      if (l.price > out[k].max) out[k].max = l.price
    }
    return out
  }, [filteredListings])

  // "Similar materials" — the cheapest listing from every OTHER category,
  // so it's always real, existing data rather than a fabricated teaser row.
  const similarMaterials = useMemo(() => {
    const cheapestByCategory = new Map()
    for (const l of listings) {
      if (l.shopCategory === categoryFilter) continue
      const current = cheapestByCategory.get(l.shopCategory)
      if (!current || l.price < current.price) cheapestByCategory.set(l.shopCategory, l)
    }
    return [...cheapestByCategory.values()].slice(0, 8)
  }, [listings, categoryFilter])

  useEffect(() => {
    if (filteredListings.length === 0) return
    const stillVisible = filteredListings.some((l) => l.id === calcListingId)
    if (!stillVisible) setCalcListingId(filteredListings[0].id)
  }, [filteredListings, calcListingId])

  const toggleBrand = (brand) => {
    setBrandFilters((prev) => {
      const next = new Set(prev)
      if (next.has(brand)) next.delete(brand)
      else next.add(brand)
      return next
    })
  }

  const clearFilters = () => {
    setCategoryFilter('all')
    setLocationFilter('all')
    setBrandFilters(new Set())
    setSupplierFilter('all')
    setMinRating(0)
    setMaxPrice(null)
    setInStockOnly(false)
    setDeliveryOnly(false)
  }

  const toggleCompare = (id) => {
    setCompareIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else if (next.size < MAX_COMPARE) next.add(id)
      return next
    })
  }

  const toggleWishlist = (id) => {
    setWishlist((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const increment = (productId) => setCart((prev) => ({ ...prev, [productId]: (prev[productId] || 0) + 1 }))
  const decrement = (productId) =>
    setCart((prev) => {
      const next = { ...prev }
      const qty = (next[productId] || 0) - 1
      if (qty <= 0) delete next[productId]
      else next[productId] = qty
      return next
    })

  const cartGroups = useMemo(() => {
    const groups = new Map()
    for (const [productId, quantity] of Object.entries(cart)) {
      if (quantity <= 0) continue
      const listing = listingById.get(productId)
      if (!listing) continue
      if (!groups.has(listing.shopId)) groups.set(listing.shopId, { shopId: listing.shopId, shopName: listing.shopName, items: [], subtotal: 0 })
      const group = groups.get(listing.shopId)
      group.items.push({ ...listing, quantity })
      group.subtotal += listing.price * quantity
    }
    return [...groups.values()]
  }, [cart, listingById])

  const cartCount = Object.values(cart).reduce((sum, q) => sum + q, 0)

  const showToast = (message) => {
    setToast(message)
    setTimeout(() => setToast(null), 3200)
  }

  // Both buttons open the confirm step, which asks where to deliver.
  const handlePlaceOrder = (shopId) => {
    const group = cartGroups.find((g) => g.shopId === shopId)
    if (!group) return
    setCartOpen(false)
    setCheckout({ shopId, shopName: group.shopName, items: group.items, editableQuantity: false })
  }

  const handleBuyNow = (listing) => {
    setCheckout({
      shopId: listing.shopId,
      shopName: listing.shopName,
      items: [{ id: listing.id, name: listing.name, unit: listing.unit, price: listing.price, quantity: 1 }],
      editableQuantity: true,
    })
  }

  const handleOrderPlaced = (data, items) => {
    const placed = checkout
    setCheckout(null)
    if (!placed.editableQuantity) {
      setCart((prev) => {
        const next = { ...prev }
        for (const item of items) delete next[item.id]
        return next
      })
    }
    showToast(`Order placed with ${placed.shopName} — check Calendar for delivery`)
  }

  const calcListing = calcListingId ? listingById.get(calcListingId) : null
  const calcSubtotal = calcListing ? calcListing.price * calcQuantity : 0
  // Delivery charges aren't published by suppliers, so they're never added in.
  const calcTotal = calcSubtotal

  const runSearch = () => setQuery(queryInput)

  return (
    <DashboardShell>
      {({ onMenuClick }) => (
        <>
          <DashboardHeader
            onMenuClick={onMenuClick}
            title="Cost comparison"
            subtitle="Compare material prices and choose cost-effective options."
          />

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
              <input
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && runSearch()}
                placeholder="Search materials, brands, suppliers..."
                className="w-full rounded-full border border-ink/15 bg-navy-900/60 py-2.5 pl-10 pr-9 text-sm text-ink outline-none placeholder:text-ink/35 focus:border-gold-500/50"
              />
              {query && (
                <button
                  onClick={() => { setQuery(''); setQueryInput('') }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/35 hover:text-ink"
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-full border border-ink/15 bg-navy-900/60 px-3.5 py-2.5 text-xs font-medium text-ink outline-none focus:border-gold-500/50"
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="rounded-full border border-ink/15 bg-navy-900/60 px-3.5 py-2.5 text-xs font-medium text-ink outline-none focus:border-gold-500/50"
            >
              <option value="all">All locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-full border border-ink/15 bg-navy-900/60 px-3.5 py-2.5 text-xs font-medium text-ink outline-none focus:border-gold-500/50"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <button
              onClick={runSearch}
              className="rounded-full bg-gold-500 px-5 py-2.5 text-xs font-semibold text-charcoal hover:bg-gold-400"
            >
              Search
            </button>
            <button
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-1.5 rounded-full border border-ink/15 px-4 py-2.5 text-xs font-semibold text-ink hover:border-gold-500/40"
            >
              <CartIcon className="h-4 w-4" /> Cart
              {cartCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setSortBy(opt.value)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
                  sortBy === opt.value ? 'border-gold-500/50 bg-gold-500/10 text-gold-300' : 'border-ink/10 text-ink/60 hover:border-ink/20'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {error && <p className="mt-5 text-sm text-red-400">{error}</p>}

          {loading ? (
            <div className="mt-16 flex justify-center">
              <Spinner className="h-6 w-6 text-ink/40" />
            </div>
          ) : listings.length === 0 && !error ? (
            <div className="app-hatch mt-6 flex flex-col items-center rounded-2xl border border-dashed border-[var(--app-line-strong)] px-6 py-12 text-center">
              <TruckRoad className="mb-3" />
              <p className="text-sm font-semibold text-ink">No material suppliers have registered yet</p>
              <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-ink/55">
                Shops appear here, with their own prices and stock, as soon as they apply and the Sankalp team approves them.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-[240px_minmax(0,1fr)] min-[1760px]:grid-cols-[220px_minmax(0,1fr)_280px]">
              {/* Filters sidebar */}
              <div className="rounded-2xl border border-ink/10 bg-navy-900/50 p-4 xl:col-start-1 xl:row-start-1 xl:h-fit">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-ink">Filters</p>
                  <button onClick={clearFilters} className="text-xs font-medium text-gold-300 hover:text-gold-200">Clear all</button>
                </div>

                <p className="mt-4 text-xs font-medium uppercase tracking-wider text-ink/40">Category</p>
                <p className="mt-1 text-sm text-ink/80">{categoryFilter === 'all' ? 'All categories' : categoryFilter} ({filteredListings.length})</p>

                <p className="mt-4 text-xs font-medium uppercase tracking-wider text-ink/40">Brand</p>
                <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto">
                  {brands.map((brand) => (
                    <label key={brand} className="flex items-center gap-2 text-sm text-ink/70">
                      <input
                        type="checkbox"
                        checked={brandFilters.has(brand)}
                        onChange={() => toggleBrand(brand)}
                        className="h-3.5 w-3.5 rounded border-ink/20 bg-navy-900 accent-gold-500"
                      />
                      {brand}
                    </label>
                  ))}
                </div>

                <p className="mt-4 text-xs font-medium uppercase tracking-wider text-ink/40">Price range</p>
                <div className="mt-2">
                  <input
                    type="range"
                    min="0"
                    max={priceCeil}
                    step={Math.max(1, Math.round(priceCeil / 100))}
                    value={effectiveMaxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-gold-500"
                  />
                  <p className="mt-1 text-xs text-ink/50">₹0 – {formatPrice(effectiveMaxPrice)}</p>
                </div>

                <p className="mt-4 text-xs font-medium uppercase tracking-wider text-ink/40">Rating</p>
                <div className="mt-2 space-y-1">
                  {[4.5, 4, 3.5].map((r) => (
                    <label key={r} className="flex items-center gap-2 text-sm text-ink/70">
                      <input
                        type="checkbox"
                        checked={minRating === r}
                        onChange={() => setMinRating(minRating === r ? 0 : r)}
                        className="h-3.5 w-3.5 rounded border-ink/20 bg-navy-900 accent-gold-500"
                      />
                      <span className="flex items-center gap-0.5">
                        {Array.from({ length: Math.floor(r) }).map((_, i) => (
                          <StarIcon key={i} className="h-3.5 w-3.5 text-gold-300" />
                        ))}
                      </span>
                      &amp; above
                    </label>
                  ))}
                </div>

                <p className="mt-4 text-xs font-medium uppercase tracking-wider text-ink/40">Supplier</p>
                <select
                  value={supplierFilter}
                  onChange={(e) => setSupplierFilter(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-ink/15 bg-navy-950/40 px-2.5 py-2 text-xs text-ink outline-none"
                >
                  <option value="all">All suppliers</option>
                  {suppliers.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>

                <div className="mt-4 space-y-2.5 border-t border-ink/10 pt-3">
                  <ToggleSwitch checked={inStockOnly} onChange={setInStockOnly} label="In stock only" />
                  <ToggleSwitch checked={deliveryOnly} onChange={setDeliveryOnly} label="Delivers to site" />
                </div>

                <button
                  onClick={() => document.getElementById('comparison-results')?.scrollIntoView({ behavior: 'smooth' })}
                  className="mt-4 w-full rounded-lg bg-gold-500 py-2 text-sm font-semibold text-charcoal hover:bg-gold-400"
                >
                  Apply filters
                </button>
              </div>

              {/* Product grid / table */}
              <div id="comparison-results" className="min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1 min-[1760px]:row-span-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="tnum text-[12.5px] text-ink/50">Showing {filteredListings.length} result{filteredListings.length === 1 ? '' : 's'}{query ? ` for "${query}"` : ''}</p>
                  <div role="radiogroup" aria-label="View" className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--app-line-strong)] bg-navy-950/40 p-0.5">
                    {[['table', 'Table'], ['grid', 'Cards']].map(([v, l]) => (
                      <button
                        key={v}
                        role="radio"
                        aria-checked={viewMode === v}
                        onClick={() => setViewMode(v)}
                        className={`h-7 rounded-md px-3 text-[12.5px] font-medium transition-colors ${viewMode === v ? 'bg-navy-900 text-ink shadow-[var(--app-shadow)]' : 'text-ink/55 hover:text-ink'}`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredListings.length === 0 ? (
                  <p className="mt-10 text-center text-sm text-ink/40">No materials match your filters.</p>
                ) : viewMode === 'table' ? (
                  <div className="app-card relative mt-3 overflow-x-auto">
                    <table className="w-full min-w-[740px] text-left text-[13px]">
                      <thead className="text-[12px] text-ink/50">
                        <tr className="border-b border-[var(--app-line)]">
                          <th className="w-10 py-2.5 pl-4"><span className="sr-only">Compare</span></th>
                          <th className="px-3 py-2.5 font-medium">Material</th>
                          <th className="px-3 py-2.5 font-medium">Supplier</th>
                          <th className="px-3 py-2.5 text-right font-medium">Price</th>
                          <th className="px-3 py-2.5 font-medium">Availability</th>
                          <th className="px-4 py-2.5"><span className="sr-only">Actions</span></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--app-line)]">
                        {filteredListings.slice(0, 60).map((listing) => {
                          const quantity = cart[listing.id] || 0
                          const outOfStock = listing.stockStatus === 'out_of_stock'
                          const isComparing = compareIds.has(listing.id)
                          const cheapest = lowestByName[`${listing.name}|${listing.unit}`]
                          const isLowest = cheapest && cheapest.count > 1 && cheapest.price < cheapest.max && listing.price === cheapest.price
                          return (
                            <tr key={listing.id} className={`align-middle transition-colors hover:bg-ink/[0.025] ${isComparing ? 'bg-gold-500/[0.06]' : ''}`}>
                              <td className="py-2.5 pl-4">
                                <input
                                  type="checkbox"
                                  checked={isComparing}
                                  onChange={() => toggleCompare(listing.id)}
                                  disabled={!isComparing && compareIds.size >= MAX_COMPARE}
                                  aria-label={`Compare ${listing.name} from ${listing.shopName}`}
                                  className="h-4 w-4 rounded accent-gold-500"
                                />
                              </td>
                              <td className="px-3 py-2.5">
                                <button onClick={() => setViewListing(listing)} className="flex items-center gap-3 text-left">
                                  <ProductImage product={listing} className="h-10 w-10 shrink-0 rounded-md border border-[var(--app-line)] object-cover" />
                                  <span className="min-w-0">
                                    <span className="block font-medium text-ink hover:underline">{listing.name}</span>
                                    <span className="block text-[12px] text-ink/50">{listing.brand}</span>
                                  </span>
                                </button>
                              </td>
                              <td className="px-3 py-2.5">
                                <span className="flex items-center gap-1.5 text-ink/80">
                                  {listing.isVerified && <CheckCircleIcon className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-label="Verified supplier" />}
                                  {listing.shopName}
                                </span>
                                <span className="text-[12px] text-ink/45">
                                  {listing.shopDistanceKm != null
                                    ? `${listing.shopDistanceKm} km away`
                                    : listing.shopLocation && !listing.shopName?.includes(listing.shopLocation)
                                      ? listing.shopLocation
                                      : ''}
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-3 py-2.5 text-right">
                                <span className="tnum font-semibold text-ink">{formatPrice(listing.price)}</span>
                                <span className="text-ink/45"> / {listing.unit}</span>
                                <span className="mt-0.5 flex justify-end gap-1.5">
                                  {isLowest && <Badge tone="moss">Lowest</Badge>}
                                  {listing.isSample && <span className="text-[11.5px] text-ink/45">Sample, not live</span>}
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-3 py-2.5">
                                <span className="block text-ink/75">{STOCK_BADGE[listing.stockStatus].text}</span>
                                <span className="block text-[12px] text-ink/45">{listing.shopDeliveryAvailable ? (deliveryDaysFor(listing.shopDeliveryEtaHours) ? `Delivery in ${deliveryDaysFor(listing.shopDeliveryEtaHours)}` : 'Delivers to site') : 'Pickup only'}</span>
                              </td>
                              <td className="whitespace-nowrap px-4 py-2.5">
                                <div className="flex items-center justify-end gap-2">
                                  {quantity === 0 ? (
                                    <Button size="sm" variant="secondary" onClick={() => increment(listing.id)} disabled={outOfStock}>Add to cart</Button>
                                  ) : (
                                    <div className="flex h-8 items-center rounded-lg border border-[var(--app-line-strong)]">
                                      <button onClick={() => decrement(listing.id)} aria-label="One less" className="h-full w-7 text-ink/70 hover:text-ink">−</button>
                                      <span className="tnum w-6 text-center text-[13px] font-medium text-ink">{quantity}</span>
                                      <button onClick={() => increment(listing.id)} disabled={outOfStock} aria-label="One more" className="h-full w-7 text-ink/70 hover:text-ink disabled:opacity-40">+</button>
                                    </div>
                                  )}
                                  <Button size="sm" variant="primary" onClick={() => handleBuyNow(listing)} disabled={outOfStock}>Buy now</Button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                    {filteredListings.slice(0, 60).map((listing, i) => {
                      const quantity = cart[listing.id] || 0
                      const outOfStock = listing.stockStatus === 'out_of_stock'
                      const isComparing = compareIds.has(listing.id)
                      const isWishlisted = wishlist.has(listing.id)
                      return (
                        <motion.div
                          key={listing.id}
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: Math.min(i * 0.02, 0.2) }}
                          className="flex flex-col gap-2.5 rounded-2xl border border-ink/10 bg-navy-900/50 p-4"
                        >
                          <div className="flex items-start justify-between">
                            <label className="flex items-center gap-1.5 text-[11px] text-ink/50">
                              <input
                                type="checkbox"
                                checked={isComparing}
                                onChange={() => toggleCompare(listing.id)}
                                disabled={!isComparing && compareIds.size >= MAX_COMPARE}
                                className="h-3.5 w-3.5 rounded border-ink/20 bg-navy-900 accent-gold-500"
                              />
                              Compare
                            </label>
                            <div className="flex items-center gap-1.5">
                              {sortBy === 'lowestPrice' && i === 0 && (
                                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">Lowest price</span>
                              )}
                              <button onClick={() => toggleWishlist(listing.id)} aria-label="Save to wishlist" className={isWishlisted ? 'text-red-400' : 'text-ink/30 hover:text-ink/60'}>
                                <svg viewBox="0 0 24 24" fill={isWishlisted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" className="h-4 w-4">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 20s-7-4.35-9.5-8.5C.7 8.2 2.4 5 5.6 5c1.7 0 3.2.9 4.1 2.3.9 1.5.3-2.3 4.1-2.3 3.2 0 4.9 3.2 3.1 6.5C19 15.65 12 20 12 20Z" />
                                </svg>
                              </button>
                            </div>
                          </div>

                          <button onClick={() => setViewListing(listing)} className="group -mx-0.5 text-left">
                            <ProductImage product={listing} className="h-28 w-full rounded-lg border border-[var(--app-line)] object-cover" />
                            <p className="mt-2.5 text-[12px] font-medium text-ink/50">{listing.brand}</p>
                            <p className="text-[14px] font-medium text-ink group-hover:underline">{listing.name}</p>
                          </button>

                          <div className="flex min-w-0 items-center gap-1.5 text-xs text-ink/60">
                            {listing.isVerified && <CheckCircleIcon className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-label="Verified supplier" />}
                            <span className="truncate">{listing.shopName}</span>
                            {listing.shopDistanceKm != null && <span className="shrink-0 text-ink/35">· {listing.shopDistanceKm} km</span>}
                          </div>

                          <div className="flex items-center gap-2 text-xs text-ink/50">
                            {listing.isSample ? (
                              <span className="rounded-full bg-amber-300/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">Sample listing</span>
                            ) : listing.reviewCount > 0 ? (
                              <span className="flex items-center gap-1">
                                <StarIcon className="h-3.5 w-3.5 text-gold-300" /> {listing.shopRating?.toFixed(1)} ({listing.reviewCount} {listing.reviewCount === 1 ? 'review' : 'reviews'})
                              </span>
                            ) : (
                              <span>No reviews yet</span>
                            )}
                          </div>

                          <p className="tnum text-[17px] font-semibold tracking-tight text-ink">
                            {formatPrice(listing.price)} <span className="text-[12.5px] font-normal text-ink/45">/ {listing.unit}</span>
                          </p>
                          {listing.isSample && <p className="-mt-2 text-[11.5px] text-ink/45">Sample price, not live</p>}

                          <span className={`inline-block w-fit rounded-full px-2 py-0.5 text-[10px] font-medium ${STOCK_BADGE[listing.stockStatus].cls}`}>
                            {STOCK_BADGE[listing.stockStatus].text}
                          </span>

                          <div className="space-y-0.5 text-[11px] text-ink/45">
                            <div className="flex items-center gap-1.5">
                              <TruckIcon className="h-3.5 w-3.5" />
                              {listing.shopDeliveryAvailable ? `Delivery: ${deliveryDaysFor(listing.shopDeliveryEtaHours)}` : 'Pickup only'}
                            </div>
                            {listing.shopDeliveryAvailable && <p className="pl-5">Delivery charge: confirm with supplier</p>}
                          </div>

                          <div className="mt-auto flex items-center gap-2 border-t border-[var(--app-line)] pt-3">
                            {quantity === 0 ? (
                              <Button size="sm" variant="secondary" className="flex-1" onClick={() => increment(listing.id)} disabled={outOfStock}>Add to cart</Button>
                            ) : (
                              <div className="flex h-8 flex-1 items-center justify-between rounded-lg border border-[var(--app-line-strong)]">
                                <button onClick={() => decrement(listing.id)} aria-label="One less" className="h-full w-8 text-ink/70 hover:text-ink">−</button>
                                <span className="tnum text-[13px] font-medium text-ink">{quantity} in cart</span>
                                <button onClick={() => increment(listing.id)} disabled={outOfStock} aria-label="One more" className="h-full w-8 text-ink/70 hover:text-ink disabled:opacity-40">+</button>
                              </div>
                            )}
                            <Button size="sm" variant="primary" className="flex-1" onClick={() => handleBuyNow(listing)} disabled={outOfStock}>Buy now</Button>
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                )}

                {/* Compare Selected Materials — inline, not floating */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-navy-900/50 px-5 py-4">
                  <div>
                    <p className="text-sm font-semibold text-ink">Compare Selected Materials ({compareIds.size})</p>
                    <p className="text-xs text-ink/40">Select 2 or more materials to compare prices, delivery, and other details.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {compareIds.size > 0 && (
                      <button onClick={() => setCompareIds(new Set())} className="text-xs text-ink/40 hover:text-ink/70">Clear</button>
                    )}
                    <button
                      onClick={() => setShowCompareModal(true)}
                      disabled={compareIds.size < 2}
                      className="rounded-full bg-gold-500 px-4 py-2 text-xs font-semibold text-charcoal disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Compare Selected
                    </button>
                  </div>
                </div>

                {/* Similar materials */}
                {similarMaterials.length > 0 && (
                  <div className="mt-5">
                    <p className="text-sm font-semibold text-ink">Similar materials</p>
                    <div className="mt-2.5 flex gap-3 overflow-x-auto pb-1">
                      {similarMaterials.map((l) => (
                        <button
                          key={l.id}
                          onClick={() => { setQueryInput(l.name); setQuery(l.name); setCategoryFilter('all') }}
                          className="flex w-32 shrink-0 flex-col items-start gap-1.5 rounded-xl border border-ink/10 bg-navy-900/50 p-2.5 text-left hover:border-gold-500/30"
                        >
                          <ProductImage product={l} className="h-16 w-full rounded-lg object-cover" />
                          <p className="line-clamp-2 text-xs text-ink/80">{l.name}</p>
                          <p className="text-xs font-semibold text-gold-300">From {formatPrice(l.price)}/{l.unit}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Cost calculator */}
              <div className="rounded-2xl border border-ink/10 bg-navy-900/50 p-4 xl:sticky xl:top-20 xl:col-start-1 xl:row-start-2 xl:h-fit min-[1760px]:col-start-3 min-[1760px]:row-start-1">
                <p className="text-sm font-semibold text-ink">Cost calculator</p>
                <div className="mt-3">
                  <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-ink/40">Material</label>
                  <select
                    value={calcListingId || ''}
                    onChange={(e) => setCalcListingId(e.target.value)}
                    className="w-full rounded-lg border border-ink/15 bg-navy-950/40 px-2.5 py-2 text-xs text-ink outline-none"
                  >
                    {filteredListings.slice(0, 60).map((l) => (
                      <option key={l.id} value={l.id}>{l.brand} — {l.name}</option>
                    ))}
                  </select>
                </div>
                <div className="mt-3">
                  <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-ink/40">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={calcQuantity}
                    onChange={(e) => setCalcQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-lg border border-ink/15 bg-navy-950/40 px-2.5 py-2 text-xs text-ink outline-none"
                  />
                </div>
                {calcListing && (
                  <div className="mt-4 space-y-1.5 border-t border-ink/10 pt-3 text-xs text-ink/60">
                    <div className="flex justify-between"><span>Unit price</span><span>{formatPrice(calcListing.price)}</span></div>
                    <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(calcSubtotal)}</span></div>
                    <div className="flex justify-between"><span>Delivery</span><span>{calcListing.shopDeliveryAvailable ? 'Confirm with supplier' : 'Pickup'}</span></div>
                    <div className="mt-2 flex justify-between border-t border-ink/10 pt-2 text-sm font-semibold text-ink">
                      <span>Material total</span>
                      <span className="text-gold-300">{formatPrice(calcTotal)}</span>
                    </div>
                    {calcListing.isSample && <p className="text-[10px] text-amber-200/80">Based on a sample price - not a live quote.</p>}
                  </div>
                )}
                <button
                  onClick={() => calcListing && setCart((prev) => ({ ...prev, [calcListing.id]: (prev[calcListing.id] || 0) + calcQuantity }))}
                  disabled={!calcListing}
                  className="mt-4 w-full rounded-lg bg-gold-500 py-2.5 text-sm font-semibold text-charcoal hover:bg-gold-400 disabled:opacity-50"
                >
                  Add to cart
                </button>

                {calcListing && (
                  <div className="mt-5 border-t border-ink/10 pt-4">
                    <PriceHistoryChart listing={calcListing} />
                  </div>
                )}
              </div>
            </div>
          )}

          <AnimatePresence>
            {showCompareModal && (
              <>
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowCompareModal(false)} className="fixed inset-0 z-40 bg-black/70" />
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="fixed inset-4 z-50 mx-auto flex max-w-4xl flex-col overflow-hidden rounded-2xl border border-ink/10 bg-navy-900 shadow-2xl sm:inset-x-8 sm:inset-y-10"
                >
                  <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
                    <p className="font-display text-sm font-semibold text-ink">Compare materials</p>
                    <button onClick={() => setShowCompareModal(false)} className="text-ink/40 hover:text-ink">✕</button>
                  </div>
                  <div className="flex-1 overflow-auto p-5">
                    <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${compareIds.size}, minmax(180px, 1fr))` }}>
                      {[...compareIds].map((id) => {
                        const l = listingById.get(id)
                        if (!l) return null
                        return (
                          <div key={id} className="rounded-xl border border-ink/10 bg-navy-950/40 p-3">
                            <ProductImage product={l} className="h-24 w-full rounded-lg object-cover" />
                            <p className="mt-2 text-xs font-medium text-gold-300/80">{l.brand} · {l.shopName}</p>
                            <p className="text-sm text-ink/90">{l.name}</p>
                            <p className="mt-2 font-display text-base font-semibold text-gold-300">{formatPrice(l.price)} <span className="text-[10px] font-normal text-ink/40">/ {l.unit}</span></p>
                            <div className="mt-2 space-y-1 text-xs text-ink/55">
                              <p>Rating: {l.shopRating != null ? l.shopRating.toFixed(1) : 'N/A'}</p>
                              <p>Location: {l.shopLocation}</p>
                              <p>Stock: {l.stockStatus.replace(/_/g, ' ')}</p>
                              <p>Delivery: {l.shopDeliveryAvailable ? deliveryDaysFor(l.shopDeliveryEtaHours) : 'Pickup only'}</p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {viewListing && (
              <>
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setViewListing(null)} className="fixed inset-0 z-40 bg-black/70" />
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-ink/10 bg-navy-900 p-5 shadow-2xl"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-gold-300/80">{viewListing.brand} · {viewListing.shopName}</p>
                      <p className="font-display text-base font-semibold text-ink">{viewListing.name}</p>
                    </div>
                    <button onClick={() => setViewListing(null)} className="text-ink/40 hover:text-ink">✕</button>
                  </div>
                  <ProductImage product={viewListing} className="mt-3 h-40 w-full rounded-xl object-cover" />
                  <p className="mt-3 font-display text-xl font-semibold text-gold-300">
                    {formatPrice(viewListing.price)} <span className="text-xs font-normal text-ink/40">/ {viewListing.unit}</span>
                  </p>
                  <div className="mt-3 space-y-1.5 text-sm text-ink/60">
                    <p className="flex items-center gap-1.5"><LocationIcon className="h-4 w-4 text-ink/40" /> {viewListing.shopAddress || viewListing.shopLocation}</p>
                    {viewListing.reviewCount > 0 && <p className="flex items-center gap-1.5"><StarIcon className="h-4 w-4 text-gold-300" /> {viewListing.shopRating?.toFixed(1)} ({viewListing.reviewCount} {viewListing.reviewCount === 1 ? 'review' : 'reviews'})</p>}
                    <p className="flex items-center gap-1.5"><TruckIcon className="h-4 w-4 text-ink/40" /> {viewListing.shopDeliveryAvailable ? `Delivery: ${deliveryDaysFor(viewListing.shopDeliveryEtaHours)} · charge confirmed by supplier` : 'Pickup only'}</p>
                    <p>Stock: {STOCK_BADGE[viewListing.stockStatus].text}</p>
                    {viewListing.isSample && <p className="rounded-lg border border-amber-300/25 bg-amber-300/10 px-3 py-2 text-xs text-amber-200/90">Sample listing for demonstration - not a real shop, and the price is not live.</p>}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button onClick={() => { increment(viewListing.id); setViewListing(null) }} className="flex-1 rounded-lg border border-gold-500/40 px-3 py-2 text-sm font-semibold text-gold-300 hover:bg-gold-500/10">Add to cart</button>
                    <button onClick={() => { handleBuyNow(viewListing); setViewListing(null) }} className="flex-1 rounded-lg bg-gold-500 px-3 py-2 text-sm font-semibold text-charcoal hover:bg-gold-400">Buy now</button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>

          <CartDrawer
            open={cartOpen}
            onClose={() => setCartOpen(false)}
            groups={cartGroups}
            onIncrement={increment}
            onDecrement={decrement}
            onPlaceOrder={handlePlaceOrder}
            placingShopId={null}
          />
          <CheckoutDialog order={checkout} onClose={() => setCheckout(null)} onPlaced={handleOrderPlaced} />

          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 340, damping: 26 }}
                className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-gold-500/40 bg-navy-900 px-5 py-2.5 text-sm text-ink shadow-2xl"
              >
                <span className="flex items-center gap-2">
                  <CheckCircleIcon className="h-4 w-4 text-emerald-400" /> {toast}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </DashboardShell>
  )
}

export default CostComparisonPage
