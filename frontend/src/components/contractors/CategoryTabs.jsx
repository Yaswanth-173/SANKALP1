import { motion } from 'framer-motion'
import { GridIcon } from './contractorIcons.jsx'

function CategoryTabs({ groups, active, onChange }) {
  const tabs = [{ id: 'all', label: 'All trades', icon: GridIcon }, ...groups.map((g) => ({ id: g.id, label: g.label }))]

  return (
    <div role="tablist" aria-label="Contractor groups" className="-mx-1 flex gap-1 overflow-x-auto border-b border-[var(--app-line)] px-1">
      {tabs.map((tab) => {
        const isActive = active === tab.id
        const Icon = tab.icon
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            role="tab"
            aria-selected={isActive}
            className={`relative shrink-0 whitespace-nowrap px-3 pb-2.5 pt-1.5 text-[13.5px] font-medium transition-colors duration-150 ${
              isActive ? 'text-ink' : 'text-ink/55 hover:text-ink'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="category-tab-pill"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-gold-500"
              />
            )}
            <span className="relative flex items-center gap-1.5">
              {Icon && <Icon className="h-3.5 w-3.5" />}
              {tab.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export default CategoryTabs
