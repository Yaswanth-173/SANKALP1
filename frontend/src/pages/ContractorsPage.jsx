import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import { Button } from '../components/app/ui.jsx'
import CategoryTabs from '../components/contractors/CategoryTabs.jsx'
import ContractorCard from '../components/contractors/ContractorCard.jsx'
import { CartIcon, SearchIcon } from '../components/contractors/contractorIcons.jsx'
import { ALL_CATEGORIES, CONTRACTOR_GROUPS, FULL_HOUSE, isCartDealNote, professionalsFor } from '../data/contractorCategories.js'
import { CONTRACTOR_PHOTOS } from '../data/contractorPhotos.js'
import { apiFetch } from '../utils/api.js'

function ContractorsPage() {
  const [activeTab, setActiveTab] = useState('all')
  const [query, setQuery] = useState('')
  const [toast, setToast] = useState(null)
  const [cartByName, setCartByName] = useState({}) // { [categoryName]: contactId }
  // Approved contractors from GET /api/contractors; null while loading.
  const [registered, setRegistered] = useState(null)

  useEffect(() => {
    apiFetch('/api/contractors')
      .then((d) => setRegistered(d.contractors ?? []))
      .catch(() => setRegistered([]))
  }, [])
  const countFor = (slug) => (registered ? professionalsFor(registered, slug).length : 0)

  useEffect(() => {
    ;(async () => {
      try {
        const data = await apiFetch('/api/messages/contacts')
        const next = {}
        data.contacts
          .filter((c) => isCartDealNote(c.dealNote))
          .forEach((c) => {
            next[c.name] = c.id
          })
        setCartByName(next)
      } catch {
        // non-fatal — cards just start unaware of existing cart state
      }
    })()
  }, [])

  const visibleCategories = useMemo(() => {
    const q = query.trim().toLowerCase()
    const groups = activeTab === 'all' ? CONTRACTOR_GROUPS : CONTRACTOR_GROUPS.filter((g) => g.id === activeTab)
    const flat = groups.flatMap((g) => g.categories)
    if (!q) return flat
    return flat.filter((c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
  }, [activeTab, query])

  const showFullHouse = activeTab === 'all' && !query.trim()

  const handleAddToCart = async (category) => {
    const data = await apiFetch('/api/messages/contacts', {
      method: 'POST',
      body: JSON.stringify({
        name: category.name,
        role: 'contractor',
        dealNote: `Added from Contractor Categories`,
      }),
    })
    setCartByName((prev) => ({ ...prev, [category.name]: data.contact.id }))
    setToast(`${category.name} added to your deals`)
    setTimeout(() => setToast(null), 3200)
  }

  const handleRemoveFromCart = async (category) => {
    const id = cartByName[category.name]
    if (!id) return
    await apiFetch(`/api/messages/contacts/${id}`, { method: 'DELETE' })
    setCartByName((prev) => {
      const next = { ...prev }
      delete next[category.name]
      return next
    })
    setToast(`${category.name} removed from your deals`)
    setTimeout(() => setToast(null), 3200)
  }

  return (
    <DashboardShell>
      {({ onMenuClick }) => (
        <>
          <DashboardHeader
            title="Contractor directory"
            subtitle="Every trade a house needs, from earthwork to interiors. Add the ones you need to your cart to follow up."
            actions={
              <Button to="/dashboard/cart" variant="secondary">
                <CartIcon className="h-4 w-4 text-ink/55" />
                Cart
                <span className="tnum rounded-md bg-ink/[0.07] px-1.5 text-xs font-semibold text-ink/70">{Object.keys(cartByName).length}</span>
              </Button>
            }
          />

          {registered && registered.length === 0 && (
            <div className="app-hatch mb-4 rounded-xl border border-dashed border-[var(--app-line-strong)] px-4 py-3.5">
              <p className="text-[13.5px] font-medium text-ink/85">No contractors have registered on Sankalp yet.</p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink/55">
                Each trade below shows its contractors as soon as they apply and the Sankalp team approves them. You can still add the trades you need to your cart.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <div className="relative max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search trades, e.g. plumbing"
                aria-label="Search trades"
                className="h-9 w-full rounded-lg border border-[var(--app-line-strong)] bg-navy-900 pl-9 pr-3 text-[13.5px] text-ink outline-none placeholder:text-ink/40 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20"
              />
            </div>

            <CategoryTabs groups={CONTRACTOR_GROUPS} active={activeTab} onChange={setActiveTab} />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeTab}-${query}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="contents"
              >
                {showFullHouse && (
                  <div className="sm:col-span-2 xl:col-span-2">
                    <ContractorCard
                      category={FULL_HOUSE}
                      featured
                      inCart={Boolean(cartByName[FULL_HOUSE.name])}
                      registered={countFor(FULL_HOUSE.slug)}
                      onAddToCart={handleAddToCart}
                      onRemoveFromCart={handleRemoveFromCart}
                    />
                  </div>
                )}
                {visibleCategories.map((cat, i) => (
                  <ContractorCard
                    key={cat.slug}
                    category={cat}
                    index={i}
                    inCart={Boolean(cartByName[cat.name])}
                    registered={countFor(cat.slug)}
                    onAddToCart={handleAddToCart}
                    onRemoveFromCart={handleRemoveFromCart}
                  />
                ))}
              </motion.div>
            </AnimatePresence>
          </div>

          {visibleCategories.length === 0 && !showFullHouse && (
            <p className="mt-10 text-center text-sm text-ink/40">No contractors match "{query}".</p>
          )}

          {Object.keys(CONTRACTOR_PHOTOS).length > 0 && (
            <details className="group mt-10 text-xs text-ink/45">
              <summary className="cursor-pointer select-none list-none hover:text-ink/70">
                Photos from Wikimedia Commons, used under free licences and cropped to fit. <span className="underline underline-offset-2">Photo credits</span>
              </summary>
              <ul className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2 xl:grid-cols-3">
                {[FULL_HOUSE, ...ALL_CATEGORIES]
                  .filter((c) => CONTRACTOR_PHOTOS[c.slug])
                  .map((c) => {
                    const p = CONTRACTOR_PHOTOS[c.slug]
                    return (
                      <li key={c.slug} className="truncate">
                        <span className="text-ink/60">{c.name}:</span>{' '}
                        <a href={p.page} target="_blank" rel="noreferrer" data-no-translate className="hover:text-gold-400 hover:underline">
                          {p.artist}, {p.license}
                        </a>
                      </li>
                    )
                  })}
              </ul>
            </details>
          )}

          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 340, damping: 26 }}
                role="status"
                className="app-pop fixed bottom-6 left-1/2 z-50 -translate-x-1/2 px-4 py-2.5 text-[13.5px] text-ink"
              >
                {toast}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </DashboardShell>
  )
}

export default ContractorsPage
