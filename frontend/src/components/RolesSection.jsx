import { motion } from 'framer-motion'
import { Link } from 'react-router'
import { ArrowUpRight, Check, Hammer, HardHat, House, Truck } from 'lucide-react'
import { SpotlightCard } from './fx/interactive.jsx'

// Who Sankalp is for, with what each person can really do today.
const ROLES = [
  {
    icon: House,
    who: 'Homeowners',
    line: 'Plan your build and see everything in one place.',
    points: ['Create projects and budgets', 'Add approved supervisors and contractors', 'Compare material prices and order'],
    cta: 'Create a free account',
    to: '/signup',
    cursor: 'Start',
    tint: 'from-gold-500/20',
  },
  {
    icon: HardHat,
    who: 'Supervisors',
    line: 'Run the site and keep the homeowner informed.',
    points: ['Post daily progress updates', 'Track budgets and expenses', 'Sign in with your SV- ID'],
    cta: 'Apply as a supervisor',
    to: '/apply?type=supervisor',
    cursor: 'Apply',
    tint: 'from-sky-500/20',
  },
  {
    icon: Hammer,
    who: 'Contractors',
    line: 'Get assigned to homes and update work from site.',
    points: ['Join project teams', 'See and update your tasks', 'Sign in with your CT- ID'],
    cta: 'Apply as a contractor',
    to: '/apply?type=contractor',
    cursor: 'Apply',
    tint: 'from-ember-500/20',
  },
  {
    icon: Truck,
    who: 'Material suppliers',
    line: 'Be found by homeowners who are building now.',
    points: ['List materials, prices and stock', 'Receive order requests', 'Sign in with your MS- ID'],
    cta: 'Apply as a supplier',
    to: '/apply?type=supplier',
    cursor: 'Apply',
    tint: 'from-emerald-500/20',
  },
]

function RolesSection() {
  return (
    <section id="roles" className="relative scroll-mt-20 overflow-hidden bg-navy-900 px-5 py-28 sm:px-8 sm:py-36">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-gold-500/40 to-transparent" />
      <div className="mx-auto max-w-3xl text-center">
        <motion.span
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.6 }}
          className="text-xs font-semibold uppercase tracking-[0.4em] text-gold-600 dark:text-gold-400"
        >
          Who it&apos;s for
        </motion.span>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="mt-4 font-display text-3xl font-semibold text-ink sm:text-5xl"
        >
          Everyone on the build, <span className="text-shimmer">on the same page</span>
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="mx-auto mt-4 max-w-xl text-ink/60"
        >
          Homeowners sign up in a minute. Professionals apply once, and the Sankalp admin approves them before they can
          be added to anyone&apos;s project.
        </motion.p>
      </div>

      <div className="mx-auto mt-16 grid max-w-7xl gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {ROLES.map((role, i) => {
          const Icon = role.icon
          return (
            <motion.div
              key={role.who}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
            >
              <SpotlightCard
                as={Link}
                to={role.to}
                data-cursor-label={role.cursor}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-ink/10 bg-navy-950/60 p-6 transition-transform duration-300 hover:-translate-y-1.5"
              >
                <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${role.tint} to-transparent opacity-60`} />
                <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-gold-500/30 bg-gradient-to-br from-gold-400/25 to-ember-500/10 text-gold-600 shadow-[0_10px_30px_-12px_rgba(234,180,36,0.7)] transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110 dark:text-gold-300">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="relative mt-5 font-display text-xl font-semibold text-ink">{role.who}</h3>
                <p className="relative mt-1.5 text-sm text-ink/60">{role.line}</p>
                <ul className="relative mt-5 flex-1 space-y-2.5">
                  {role.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-sm text-ink/75">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-600 dark:text-gold-400" />
                      {p}
                    </li>
                  ))}
                </ul>
                <span className="relative mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-600 dark:text-gold-400">
                  {role.cta}
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </SpotlightCard>
            </motion.div>
          )
        })}
      </div>
    </section>
  )
}

export default RolesSection
