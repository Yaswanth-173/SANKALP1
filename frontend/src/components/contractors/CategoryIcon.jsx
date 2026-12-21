import { ICON_MAP, HammerIcon } from './contractorIcons.jsx'

/**
 * The trade's line icon on a small brass-tinted tile.
 * `tone="glass"` is the frosted version used on top of photos.
 */
function CategoryIcon({ category, size = 'md', tone = 'brass' }) {
  const Icon = ICON_MAP[category?.icon] || HammerIcon
  const box = { sm: 'h-9 w-9 rounded-lg', md: 'h-11 w-11 rounded-[10px]', lg: 'h-14 w-14 rounded-xl' }[size]
  const glyph = { sm: 'h-[18px] w-[18px]', md: 'h-[22px] w-[22px]', lg: 'h-7 w-7' }[size]
  const look =
    tone === 'glass'
      ? 'border-white/25 bg-black/35 text-[#f0c978] shadow-[0_6px_20px_-6px_rgba(0,0,0,0.6)] backdrop-blur-md'
      : 'border-gold-500/25 bg-gold-500/10 text-gold-400'
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center border ${look} ${box}`}>
      <Icon className={glyph} />
    </span>
  )
}

export default CategoryIcon
