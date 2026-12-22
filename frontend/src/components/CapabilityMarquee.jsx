import { Building2, CalendarDays, ClipboardCheck, IndianRupee, ListChecks, MessageSquare, ShieldCheck, Truck, Users, Wallet } from 'lucide-react'

// Things Sankalp actually does today, scrolling past in an endless strip.
const ITEMS = [
  { icon: Building2, label: 'Projects' },
  { icon: ClipboardCheck, label: 'Daily progress updates' },
  { icon: Wallet, label: 'Budgets & expenses' },
  { icon: IndianRupee, label: 'Material price comparison' },
  { icon: Truck, label: 'Supplier orders' },
  { icon: ListChecks, label: 'Task tracking' },
  { icon: CalendarDays, label: 'Site calendar' },
  { icon: MessageSquare, label: 'Messages' },
  { icon: ShieldCheck, label: 'Admin-approved professionals' },
  { icon: Users, label: 'Project teams' },
]

function Row({ tone }) {
  return (
    <ul className="flex shrink-0 items-center gap-9 pr-9">
      {ITEMS.map(({ icon: Icon, label }) => (
        <li key={label} className="flex items-center gap-3 whitespace-nowrap font-display text-base font-bold uppercase tracking-[0.12em] sm:text-xl">
          <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${tone === 'gold' ? 'text-charcoal/80' : 'text-gold-400'}`} />
          {label}
          <span aria-hidden="true" className={`ml-5 text-lg ${tone === 'gold' ? 'text-charcoal/50' : 'text-gold-500/60'}`}>
            ✦
          </span>
        </li>
      ))}
    </ul>
  )
}

/** One band of site tape that runs endlessly across the page. */
function Tape({ tone, reverse, t, className }) {
  return (
    <div className={`tape tape-${tone} ${className}`}>
      <div className="fx-marquee-wrap overflow-hidden">
        <div className={`fx-marquee flex w-max ${reverse ? 'fx-marquee-rev' : ''}`} style={{ '--t': t }}>
          <Row tone={tone} />
          <div aria-hidden="true" className="flex shrink-0">
            <Row tone={tone} />
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * What Sankalp manages, on two bands of construction tape that cross each
 * other and run in opposite directions. Hover a band to pause it.
 */
function CapabilityMarquee() {
  return (
    <section aria-label="What Sankalp manages" className="relative z-10 -mt-6 h-44 overflow-hidden bg-transparent sm:-mt-10 sm:h-56">
      <Tape tone="dark" reverse t="70s" className="absolute left-[-5%] top-1/2 w-[110%] -translate-y-1/2 rotate-[3deg]" />
      <Tape tone="gold" t="48s" className="absolute left-[-5%] top-1/2 w-[110%] -translate-y-1/2 -rotate-[2.5deg]" />
    </section>
  )
}

export default CapabilityMarquee
