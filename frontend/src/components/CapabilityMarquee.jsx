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
    <ul className="flex shrink-0 items-center gap-10 pr-10">
      {ITEMS.map(({ icon: Icon, label }) => (
        <li key={label} className="flex items-center gap-3 whitespace-nowrap text-sm font-medium text-ink/65 sm:text-base">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-500/10 text-gold-600 ring-1 ring-gold-500/25 dark:text-gold-400">
            <Icon className="h-4 w-4" />
          </span>
          {label}
          <span aria-hidden="true" className="ml-6 h-1 w-1 rounded-full bg-gold-500/50" />
        </li>
      ))}
    </ul>
  )
}

function CapabilityMarquee() {
  return (
    <section aria-label="What Sankalp manages" className="relative border-y border-ink/5 bg-navy-950 py-6">
      <div className="fx-marquee-wrap overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
        <div className="fx-marquee flex w-max" style={{ '--t': '55s' }}>
          <Row />
          <div aria-hidden="true" className="flex shrink-0">
            <Row />
          </div>
        </div>
      </div>
    </section>
  )
}

export default CapabilityMarquee
