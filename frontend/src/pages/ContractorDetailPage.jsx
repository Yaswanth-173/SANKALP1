import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import { BackArrowIcon, ChevronRightIcon } from '../components/dashboard/icons.jsx'
import { CartIcon, CheckCircleIcon, HammerIcon } from '../components/contractors/contractorIcons.jsx'
import { ContractorHero } from '../components/contractors/ContractorPhoto.jsx'
import AddToProject from '../components/app/AddToProject.jsx'
import { WorkPhotoGallery } from '../components/app/WorkPhotos.jsx'
import { Avatar } from '../components/app/ui.jsx'
import { findCategoryBySlug, FULL_HOUSE, isCartDealNote, professionalsFor } from '../data/contractorCategories.js'
import { apiFetch } from '../utils/api.js'
import Spinner from '../components/Spinner.jsx'

const initials = (name) =>
  name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

function ContractorDetailPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const category = findCategoryBySlug(slug)
  const [busy, setBusy] = useState(false)
  const [cartId, setCartId] = useState(null)
  const [cartDealNote, setCartDealNote] = useState(null)
  const [checkingCart, setCheckingCart] = useState(true)
  const [toast, setToast] = useState(null)
  // Registered, Sankalp-approved contractors who do this kind of work.
  const [pros, setPros] = useState([])
  const [loadingPros, setLoadingPros] = useState(true)
  const [selectedMemberId, setSelectedMemberId] = useState(null)
  const [view, setView] = useState('list') // 'list' | 'profile'
  const [projects, setProjects] = useState([])
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    apiFetch('/api/projects').then((d) => setProjects(d.projects ?? [])).catch(() => {})
  }, [])

  const stats = useMemo(() => {
    const years = pros.map((m) => m.experienceYears ?? 0)
    const ratings = pros.map((m) => m.rating).filter((r) => r != null)
    return {
      minExp: years.length ? Math.min(...years) : 0,
      maxExp: years.length ? Math.max(...years) : 0,
      avgRating: ratings.length ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)) : null,
      available: pros.filter((m) => m.availability === 'Available').length,
    }
  }, [pros])

  useEffect(() => {
    if (!category) return
    ;(async () => {
      try {
        const data = await apiFetch('/api/contractors')
        setPros(professionalsFor(data.contractors, category.slug))
      } catch {
        setPros([])
      } finally {
        setLoadingPros(false)
      }
    })()

    ;(async () => {
      try {
        const data = await apiFetch('/api/messages/contacts')
        const match = data.contacts.find((c) => c.name === category.name && isCartDealNote(c.dealNote))
        setCartId(match ? match.id : null)
        setCartDealNote(match ? match.dealNote : null)
      } catch {
        setCartId(null)
        setCartDealNote(null)
      } finally {
        setCheckingCart(false)
      }
    })()
  }, [category])

  // Once both the team roster and any existing request are loaded, restore
  // which specific person was previously requested (if any) and jump
  // straight to their profile instead of the picker list.
  useEffect(() => {
    if (!pros.length || !cartDealNote) return
    const marker = 'Requested: '
    const idx = cartDealNote.indexOf(marker)
    if (idx === -1) return
    const requestedText = cartDealNote.slice(idx + marker.length)
    const match = pros.find((m) => requestedText.startsWith(m.name))
    if (match) {
      setSelectedMemberId(match.id)
      setView('profile')
    }
  }, [pros, cartDealNote])

  if (!category) {
    return (
      <DashboardShell>
        {({ onMenuClick }) => (
          <>
            <DashboardHeader onMenuClick={onMenuClick} title="Not found" subtitle="This contractor category doesn't exist." />
            <button
              onClick={() => navigate('/dashboard/contractors')}
              className="mt-6 flex items-center gap-2 text-sm text-ink/60 hover:text-ink"
            >
              <BackArrowIcon className="h-4 w-4" /> Back to Contractors
            </button>
          </>
        )}
      </DashboardShell>
    )
  }

  const isFullHouse = category.slug === FULL_HOUSE.slug
  const services = isFullHouse ? null : category.services
  const selectedMember = pros.find((m) => m.id === selectedMemberId) || null

  const handleSelectMember = (memberId) => {
    setSelectedMemberId(memberId)
    setAdding(false)
    setView('profile')
  }

  const handleToggleRequest = async () => {
    if (busy) return
    setBusy(true)
    try {
      if (cartId) {
        await apiFetch(`/api/messages/contacts/${cartId}`, { method: 'DELETE' })
        setCartId(null)
        setCartDealNote(null)
        setToast('Removed from your cart')
      } else {
        const baseNote = isFullHouse ? 'Complete home construction package requested' : 'Added from Contractor Categories'
        const dealNote = selectedMember
          ? `${baseNote} — Requested: ${selectedMember.name} (${selectedMember.role})`
          : baseNote
        const data = await apiFetch('/api/messages/contacts', {
          method: 'POST',
          body: JSON.stringify({ name: category.name, role: 'contractor', dealNote }),
        })
        setCartId(data.contact.id)
        setCartDealNote(dealNote)
        setToast(selectedMember ? `${selectedMember.name} saved to your cart` : 'Saved to your cart')
      }
      setTimeout(() => setToast(null), 3200)
    } finally {
      setBusy(false)
    }
  }

  const showPicker = view === 'list' || !selectedMember
  const headerTitle = view === 'profile' && selectedMember ? selectedMember.name : category.name
  const headerSubtitle = view === 'profile' && selectedMember ? `${selectedMember.trade} · ${category.name}` : category.description

  return (
    <DashboardShell>
      {({ onMenuClick }) => (
        <>
          <DashboardHeader onMenuClick={onMenuClick} title={headerTitle} subtitle={headerSubtitle} />

          {view === 'profile' && selectedMember ? (
            <button
              onClick={() => setView('list')}
              className="flex items-center gap-1.5 text-[13px] font-medium text-ink/55 transition-colors hover:text-ink"
            >
              <BackArrowIcon className="h-4 w-4" /> Back to the list
            </button>
          ) : (
            <button
              onClick={() => navigate('/dashboard/contractors')}
              className="flex items-center gap-1.5 text-[13px] font-medium text-ink/55 transition-colors hover:text-ink"
            >
              <BackArrowIcon className="h-4 w-4" /> Back to Contractors
            </button>
          )}

          <AnimatePresence mode="wait">
            {showPicker ? (
              <motion.div
                key="list"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                <ContractorHero category={category} label={isFullHouse ? 'Full House Construction' : category.groupLabel} />

                {isFullHouse ? (
                  <div className="mt-6 rounded-2xl border border-ink/10 bg-navy-900/50 p-6">
                    <h3 className="text-base font-semibold text-ink">{FULL_HOUSE.packageTitle}</h3>
                    <p className="mt-1 text-sm text-ink/50">Everything your build needs, coordinated end to end.</p>
                    <div className="mt-5 space-y-1">
                      {FULL_HOUSE.checklist.map((step, i) => (
                        <div key={step} className="flex items-center gap-3 border-b border-ink/5 py-2.5 last:border-b-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold-500/15 text-gold-400">
                            <CheckCircleIcon className="h-4 w-4" />
                          </span>
                          <span className="text-sm text-ink/80">{step}</span>
                          <span className="ml-auto text-xs text-ink/25">Step {i + 1}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 rounded-2xl border border-ink/10 bg-navy-900/50 p-6">
                    <h3 className="text-base font-semibold text-ink">Services Offered</h3>
                    <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {services?.map((service) => (
                        <div key={service} className="flex items-center gap-2.5 rounded-lg border border-ink/10 bg-navy-950/40 px-3 py-2">
                          <CheckCircleIcon className="h-4 w-4 shrink-0 text-gold-400" />
                          <span className="text-sm text-ink/80">{service}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {category.bestFor && (
                  <div className="mt-6 rounded-2xl border border-ink/10 bg-navy-900/40 p-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink/40">Best For</p>
                    <p className="mt-1.5 text-sm text-ink/75">{category.bestFor}</p>
                  </div>
                )}

                <div className="mt-6 rounded-2xl border border-ink/10 bg-navy-900/40 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-ink">Registered contractors</h3>
                    {!loadingPros && (
                      <span className={`text-xs ${pros.length ? 'text-emerald-400' : 'text-ink/40'}`}>
                        {pros.length === 0 ? 'None registered yet' : pros.length === 1 ? '1 approved contractor' : `${pros.length} approved contractors`}
                      </span>
                    )}
                  </div>

                  {loadingPros ? (
                    <div className="mt-6 flex justify-center">
                      <Spinner className="h-5 w-5 text-ink/40" />
                    </div>
                  ) : pros.length ? (
                    <>
                      <p className="mt-1 text-sm text-ink/50">Each one applied to Sankalp and was approved by the Sankalp team.</p>
                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-lg border border-ink/10 bg-navy-950/40 px-3 py-2.5 text-center">
                          <p className="text-xs text-ink/40">Experience</p>
                          <p className="mt-1 text-sm font-semibold text-ink">{stats.minExp === stats.maxExp ? `${stats.minExp} yrs` : `${stats.minExp}–${stats.maxExp} yrs`}</p>
                        </div>
                        <div className="rounded-lg border border-ink/10 bg-navy-950/40 px-3 py-2.5 text-center">
                          <p className="text-xs text-ink/40">Rating</p>
                          {stats.avgRating != null ? (
                            <p className="mt-1 text-sm font-semibold text-gold-300">★ {stats.avgRating}/5</p>
                          ) : (
                            <p className="mt-1 text-sm font-medium text-ink/45">No ratings yet</p>
                          )}
                        </div>
                        <div className="rounded-lg border border-ink/10 bg-navy-950/40 px-3 py-2.5 text-center">
                          <p className="text-xs text-ink/40">Availability</p>
                          <p className="mt-1 text-sm font-semibold text-ink">{`${stats.available}/${pros.length} available`}</p>
                        </div>
                        <div className="rounded-lg border border-ink/10 bg-navy-950/40 px-3 py-2.5 text-center">
                          <p className="text-xs text-ink/40">Contractors</p>
                          <p className="mt-1 text-sm font-semibold text-ink">{pros.length}</p>
                        </div>
                      </div>

                      <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-ink/40">
                        Choose a Professional
                      </p>
                      <div className="space-y-1.5">
                        {pros.map((member, i) => (
                          <motion.button
                            type="button"
                            key={member.id}
                            onClick={() => handleSelectMember(member.id)}
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.3, delay: Math.min(i * 0.03, 0.5) }}
                            whileHover={{ x: 2 }}
                            className="flex w-full items-center gap-3 rounded-lg border border-ink/10 bg-navy-950/30 px-3 py-2.5 text-left transition-colors duration-150 hover:border-gold-500/40 hover:bg-gold-500/5"
                          >
                            {member.avatarUrl ? (
                              <Avatar name={member.name} src={member.avatarUrl} size={36} />
                            ) : (
                              <span data-no-translate className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-500/15 text-xs font-semibold text-gold-300">
                                {initials(member.name)}
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-ink">{member.name}</p>
                              <p className="truncate text-xs text-ink/45">
                                {member.companyName && member.companyName !== member.name && <span data-no-translate>{member.companyName} · </span>}
                                {`${member.experienceYears} yrs experience`}
                              </p>
                            </div>
                            <span data-no-translate className="hidden shrink-0 rounded-md border border-[var(--app-line-strong)] px-1.5 py-0.5 font-mono text-[11px] text-ink/60 sm:inline">
                              {member.partnerId}
                            </span>
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                member.availability === 'Available' ? 'bg-emerald-400' : 'bg-ink/25'
                              }`}
                            />
                            {member.rating != null && (
                              <span className="shrink-0 text-xs font-medium text-gold-300">★ {member.rating}</span>
                            )}
                            <ChevronRightIcon className="h-4 w-4 shrink-0 text-ink/30" />
                          </motion.button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="mt-4 rounded-xl border border-dashed border-[var(--app-line-strong)] px-4 py-5">
                      <p className="text-sm font-medium text-ink/80">No contractors for this kind of work have registered on Sankalp yet.</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink/55">
                        They appear here as soon as they apply and the Sankalp team approves them. Until then, you can save this trade to your cart so it stays on your list.
                      </p>
                    </div>
                  )}
                </div>

                {!pros.length && !loadingPros && (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleToggleRequest}
                    disabled={busy || checkingCart}
                    className={`mt-6 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition-colors duration-200 sm:w-auto sm:px-8 ${
                      cartId
                        ? 'bg-emerald-500/15 text-emerald-400 hover:bg-red-400/15 hover:text-red-400'
                        : 'bg-gold-500 text-charcoal hover:bg-gold-400'
                    } disabled:cursor-wait disabled:opacity-80`}
                  >
                    {busy || checkingCart ? (
                      <Spinner className="h-4 w-4" />
                    ) : cartId ? (
                      <>
                        <CheckCircleIcon className="h-4 w-4" /> In your cart
                      </>
                    ) : (
                      <>
                        <CartIcon className="h-4 w-4" /> Save to cart
                      </>
                    )}
                  </motion.button>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="profile"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                {selectedMember && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-6 rounded-2xl border border-gold-500/30 bg-gradient-to-br from-gold-500/10 via-navy-900/60 to-navy-900/60 p-6"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      {selectedMember.avatarUrl ? (
                        <Avatar name={selectedMember.name} src={selectedMember.avatarUrl} size={80} className="ring-2 ring-gold-500/40" />
                      ) : (
                        <span data-no-translate className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gold-500/15 font-display text-2xl font-bold text-gold-300">
                          {initials(selectedMember.name)}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-xl font-semibold text-ink">{selectedMember.name}</h2>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide ${
                              selectedMember.availability === 'Available'
                                ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-400'
                                : 'border-ink/15 bg-ink/5 text-ink/50'
                            }`}
                          >
                            {selectedMember.availability}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-ink/60">
                          {selectedMember.companyName && selectedMember.companyName !== selectedMember.name && (
                            <span data-no-translate>{selectedMember.companyName} · </span>
                          )}
                          {selectedMember.trade}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                          <span className="text-ink/70">{`${selectedMember.experienceYears} yrs experience`}</span>
                          {selectedMember.rating != null ? (
                            <span className="font-medium text-gold-300">★ {selectedMember.rating}/5</span>
                          ) : (
                            <span className="text-ink/45">No ratings yet</span>
                          )}
                          <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-emerald-400">
                            <CheckCircleIcon className="h-3.5 w-3.5" />
                            Approved by the Sankalp team
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 self-start rounded-md border border-[var(--app-line-strong)] bg-navy-950/60 px-2.5 py-1.5 text-right leading-none">
                        <span className="block text-[9.5px] font-medium uppercase tracking-wider text-ink/45">Sankalp ID</span>
                        <span data-no-translate className="mt-1 block font-mono text-[13px] font-semibold text-ink">{selectedMember.partnerId}</span>
                      </span>
                    </div>
                    <WorkPhotoGallery
                      photos={selectedMember.photos ?? []}
                      owner={selectedMember.name}
                      className="mt-5 border-t border-ink/10 pt-5"
                    />
                    <AnimatePresence>
                      {adding && (
                        <AddToProject
                          partner={{ partnerId: selectedMember.partnerId, fullName: selectedMember.name, type: 'contractor' }}
                          projects={projects}
                          onClose={() => setAdding(false)}
                        />
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}

                {category.bestFor && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-6 rounded-2xl border border-ink/10 bg-navy-900/40 p-5"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink/40">Best For</p>
                    <p className="mt-1.5 text-sm text-ink/75">{category.bestFor}</p>
                  </motion.div>
                )}

                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="mt-6 flex flex-col gap-3 sm:flex-row"
                >
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setAdding((v) => !v)}
                    aria-expanded={adding}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gold-500 py-3.5 text-sm font-semibold text-charcoal transition-colors duration-200 hover:bg-gold-400 sm:flex-none sm:px-8"
                  >
                    <HammerIcon className="h-4 w-4" />
                    {adding ? 'Close' : 'Add to a project'}
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleToggleRequest}
                    disabled={busy || checkingCart}
                    className={`group/req flex flex-1 items-center justify-center gap-2 rounded-xl border py-3.5 text-sm font-semibold transition-colors duration-200 sm:flex-none sm:px-8 ${
                      cartId
                        ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-400 hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-400'
                        : 'border-ink/15 text-ink/75 hover:border-gold-500/30 hover:text-ink'
                    } disabled:cursor-wait disabled:opacity-80`}
                  >
                    {busy || checkingCart ? (
                      <Spinner className="h-4 w-4" />
                    ) : cartId ? (
                      <>
                        <CheckCircleIcon className="h-4 w-4 group-hover/req:hidden" />
                        <span className="group-hover/req:hidden">In your cart</span>
                        <span className="hidden group-hover/req:inline">Remove from cart</span>
                      </>
                    ) : (
                      <>
                        <CartIcon className="h-4 w-4" />
                        Save to cart
                      </>
                    )}
                  </motion.button>
                </motion.div>
                <p className="mt-3 text-xs text-ink/45">
                  Adding them to a project tells them in Sankalp and by email. You agree the work and the price with them directly.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 340, damping: 26 }}
                className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-gold-500/40 bg-navy-900 px-5 py-2.5 text-sm text-ink shadow-2xl"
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

export default ContractorDetailPage
