import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import Spinner from '../components/Spinner.jsx'
import { CartIcon } from '../components/contractors/contractorIcons.jsx'
import CategoryIcon from '../components/contractors/CategoryIcon.jsx'
import { Button, Card, EmptyState } from '../components/app/ui.jsx'
import { findCategoryByName, isCartDealNote } from '../data/contractorCategories.js'
import { apiFetch } from '../utils/api.js'
import { appLocale } from '../i18n/locale.js'

function CartPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removingId, setRemovingId] = useState(null)

  useEffect(() => {
    ;(async () => {
      try {
        const data = await apiFetch('/api/messages/contacts')
        setItems(data.contacts.filter((c) => isCartDealNote(c.dealNote)))
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const handleRemove = async (id) => {
    setRemovingId(id)
    try {
      await apiFetch(`/api/messages/contacts/${id}`, { method: 'DELETE' })
      setItems((prev) => prev.filter((i) => i.id !== id))
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <DashboardShell>
      <DashboardHeader
        title="Cart"
        subtitle="Trades you've shortlisted for your build. You agree the work and price with contractors directly. There is no online payment."
        actions={
          items.length > 0 && (
            <Button to="/dashboard/contractors" variant="secondary">
              Add more trades
            </Button>
          )
        }
      />

      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-24">
          <Spinner className="h-6 w-6 text-ink/40" />
        </div>
      ) : items.length === 0 ? (
        <Card className="max-w-2xl">
          <EmptyState
            icon={CartIcon}
            title="Your cart is empty"
            action={
              <Button variant="primary" onClick={() => navigate('/dashboard/contractors')}>
                Browse the contractor directory
              </Button>
            }
          >
            Add the trades your house needs, such as civil, electrical or plumbing, and follow up with them from here.
          </EmptyState>
        </Card>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--app-line)] px-4 py-3 sm:px-5">
              <h2 className="text-[13.5px] font-semibold text-ink">Shortlisted trades</h2>
              <span className="tnum text-[13px] text-ink/50">{items.length} {items.length === 1 ? 'item' : 'items'}</span>
            </div>
            <ul className="divide-y divide-[var(--app-line)]">
              <AnimatePresence initial={false}>
                {items.map((item) => {
                  const category = findCategoryByName(item.name)
                  const requested = item.dealNote?.includes('Requested:') ? item.dealNote.split('Requested:')[1].trim() : null
                  return (
                    <motion.li
                      key={item.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="flex gap-4 px-4 py-4 sm:px-5"
                    >
                      <CategoryIcon category={category} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-[14px] font-semibold text-ink">{item.name}</h3>
                            {requested && <p className="mt-0.5 text-[12.5px] font-medium text-gold-400">Requested: {requested}</p>}
                          </div>
                          <span className="shrink-0 text-[12px] text-ink/45">
                            Added {new Date(item.createdAt || item.lastMessageAt || Date.now()).toLocaleDateString(appLocale(), { day: 'numeric', month: 'short' })}
                          </span>
                        </div>
                        {category?.description && <p className="mt-1 text-[13px] leading-relaxed text-ink/55">{category.description}</p>}
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium">
                          {category && (
                            <Link to={`/dashboard/contractors/${category.slug}`} className="text-ink/70 hover:text-ink hover:underline">
                              View specialists
                            </Link>
                          )}
                          <Link to="/dashboard/messages" className="text-ink/70 hover:text-ink hover:underline">
                            Open conversation
                          </Link>
                          <button
                            onClick={() => handleRemove(item.id)}
                            disabled={removingId === item.id}
                            className="flex items-center gap-1.5 text-red-400 hover:underline disabled:opacity-60"
                          >
                            {removingId === item.id && <Spinner className="h-3 w-3" />}
                            Remove
                          </button>
                        </div>
                      </div>
                    </motion.li>
                  )
                })}
              </AnimatePresence>
            </ul>
          </Card>

          <Card className="p-5 lg:sticky lg:top-20">
            <h2 className="text-[13.5px] font-semibold text-ink">What happens next</h2>
            <ol className="mt-4 space-y-4">
              {[
                ['Check the specialists', 'Open each trade to see the kinds of work it covers.'],
                ['Talk it through', 'Agree the scope, dates and price in Messages or over the phone.'],
                ['Bring them onto the project', 'Once agreed, add approved contractors to your project from Professionals using their CT- ID.'],
              ].map(([title, body], i) => (
                <li key={title} className="flex gap-3">
                  <span className="tnum flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--app-line-strong)] text-xs font-semibold text-ink/70">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-[13.5px] font-medium text-ink">{title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink/55">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Button to="/dashboard/professionals" variant="primary" className="mt-5 w-full">
              Find approved contractors
            </Button>
          </Card>
        </div>
      )}
    </DashboardShell>
  )
}

export default CartPage
