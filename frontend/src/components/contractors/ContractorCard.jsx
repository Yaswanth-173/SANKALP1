import { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router'
import { CartIcon, CheckCircleIcon } from './contractorIcons.jsx'
import CategoryIcon from './CategoryIcon.jsx'
import Spinner from '../Spinner.jsx'

function ContractorCard({ category, index = 0, featured = false, inCart = false, onAddToCart, onRemoveFromCart }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)

  const handleToggleCart = async (e) => {
    e.stopPropagation()
    if (busy) return
    setBusy(true)
    try {
      if (inCart) {
        await onRemoveFromCart(category)
      } else {
        await onAddToCart(category)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index * 0.02, 0.2), ease: 'easeOut' }}
      onClick={() => navigate(`/dashboard/contractors/${category.slug}`)}
      className={`group relative flex cursor-pointer flex-col rounded-2xl border p-5 transition-colors duration-300 ${
        featured
          ? 'border-gold-500/50 bg-gradient-to-br from-gold-500/10 via-navy-900/60 to-navy-900/60 hover:border-gold-500/70'
          : 'border-ink/10 bg-navy-900/50 hover:border-gold-500/30'
      }`}
    >
      {featured && (
        <span className="absolute right-4 top-4 rounded-md bg-gold-500/15 px-2 py-0.5 text-[11.5px] font-medium text-gold-400">
          One contractor, whole house
        </span>
      )}

      <CategoryIcon category={category} size={featured ? 'lg' : 'md'} />

      <h3 className={`mt-3.5 font-semibold tracking-tight text-ink ${featured ? 'text-[17px]' : 'text-[15px]'}`}>
        {category.name}
      </h3>
      <p className="mt-1 flex-1 text-[13px] leading-relaxed text-ink/55">{category.description}</p>

      <div className="mt-4 flex items-center gap-2 border-t border-[var(--app-line)] pt-3.5">
        <button
          onClick={(e) => {
            e.stopPropagation()
            navigate(`/dashboard/contractors/${category.slug}`)
          }}
          className="h-8 rounded-lg px-2.5 text-[13px] font-medium text-ink/65 transition-colors hover:bg-ink/[0.05] hover:text-ink"
        >
          Details
        </button>
        <button
          onClick={handleToggleCart}
          aria-label={inCart ? `Remove ${category.name} from cart` : `Add ${category.name} to cart`}
          disabled={busy}
          className={`group/cart ml-auto flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-colors duration-150 ${
            inCart
              ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-400'
              : 'border border-[var(--app-line-strong)] bg-navy-900 text-ink hover:border-gold-500 hover:bg-gold-500/10'
          } disabled:cursor-wait disabled:opacity-80`}
        >
          {busy ? (
            <Spinner className="h-3.5 w-3.5" />
          ) : inCart ? (
            <>
              <CheckCircleIcon className="h-3.5 w-3.5 group-hover/cart:hidden" />
              <span className="group-hover/cart:hidden">In cart</span>
              <span className="hidden group-hover/cart:inline">Remove</span>
            </>
          ) : (
            <>
              <CartIcon className="h-3.5 w-3.5" /> Add to cart
            </>
          )}
        </button>
      </div>
    </motion.div>
  )
}

export default ContractorCard
