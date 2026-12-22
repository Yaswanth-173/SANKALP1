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

function Row() {
  return (
    <ul className="flex shrink-0 items-center gap-9 pr-9">
      {ITEMS.map(({ icon: Icon, label }) => (
        <li key={label} className="flex items-center gap-3 whitespace-nowrap font-display text-sm font-bold uppercase tracking-[0.12em] sm:text-lg">
          <Icon className="h-5 w-5 text-charcoal/80" />
          {label}
          <span aria-hidden="true" className="ml-5 text-base text-charcoal/50">
            ✦
          </span>
        </li>
      ))}
    </ul>
  )
}

/**
 * What Sankalp manages, on one straight band of gold site tape that runs
 * endlessly across the page. Hover it to pause.
 */
function CapabilityMarquee() {
  return (
    <section aria-label="What Sankalp manages" className="relative z-10 bg-navy-950 py-5 sm:py-6">
      <div className="tape tape-gold">
        <div className="fx-marquee-wrap overflow-hidden">
          <div className="fx-marquee flex w-max" style={{ '--t': '60s' }}>
            <Row />
            <div aria-hidden="true" className="flex shrink-0">
              <Row />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default CapabilityMarquee
