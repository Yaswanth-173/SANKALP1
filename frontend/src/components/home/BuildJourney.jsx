import { motion } from 'framer-motion'
import AnimatedIcon from '../dashboard/AnimatedIcon.jsx'
import { cx, formatDay } from '../app/ui.jsx'

const EASE = [0.16, 1, 0.3, 1]

/**
 * The six build stages as a track: done stages are gold with a tick, the
 * stage under way pulses with a "You are here" marker, and the line fills
 * up to how far the build has really got.
 */
export default function BuildJourney({ stages }) {
  const n = stages.length
  const wip = stages.findIndex((s) => s.status === 'in_progress')
  const done = stages.filter((s) => s.status === 'completed').length
  const reach = wip >= 0 ? (wip + stages[wip].fraction * 0.9) / (n - 1) : done === n ? 1 : 0

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <div className="relative min-w-[660px] pt-10">
        {/* the track, from the first stage to the last */}
        <div className="absolute top-[62px] h-[4px] rounded-full bg-ink/[0.08]" style={{ left: `${50 / n}%`, right: `${50 / n}%` }}>
          <motion.div
            className="home-bar home-bar-shine tone-gold h-full rounded-full"
            initial={{ width: '0%' }}
            whileInView={{ width: `${reach * 100}%` }}
            viewport={{ once: true }}
            transition={{ duration: 1.8, delay: 0.5, ease: EASE }}
          />
        </div>

        <motion.ol
          className="relative grid"
          style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '0px 0px -30px 0px' }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.15 } } }}
        >
          {stages.map((s) => (
            <Step key={s.key} stage={s} />
          ))}
        </motion.ol>
      </div>
    </div>
  )
}

function Step({ stage: s }) {
  const isDone = s.status === 'completed'
  const isNow = s.status === 'in_progress'
  return (
    <motion.li
      className="ai-host group flex flex-col items-center px-1.5 text-center"
      variants={{
        hidden: { opacity: 0, y: 18, scale: 0.8 },
        show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 260, damping: 18 } },
      }}
    >
      <div className="relative h-11 w-11">
        {isNow && (
          <motion.span
            className="absolute -top-8 left-1/2 whitespace-nowrap rounded-full bg-gold-500 px-2 py-0.5 text-[10.5px] font-semibold text-charcoal shadow-[0_6px_16px_-6px_var(--home-b)]"
            style={{ x: '-50%' }}
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            You are here
          </motion.span>
        )}
        {isNow && <span aria-hidden="true" className="home-orbit absolute -inset-[7px] rounded-full border-2 border-dashed border-gold-500/55" />}
        <span
          className={cx(
            'relative flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-110',
            isDone && 'bg-[linear-gradient(135deg,var(--home-a),var(--home-b))] text-charcoal shadow-[0_8px_20px_-8px_var(--home-b)]',
            isNow && 'home-pulse tone-gold bg-navy-900 text-gold-400 ring-2 ring-gold-500',
            !isDone && !isNow && 'border border-dashed border-ink/25 bg-navy-800 text-ink/35',
          )}
        >
          <AnimatedIcon name={s.key} loop={isNow} className="h-5 w-5" />
        </span>
        {isDone && (
          <motion.span
            aria-hidden="true"
            className="absolute -bottom-1 -right-1 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-navy-900"
            variants={{ hidden: { scale: 0 }, show: { scale: 1, transition: { type: 'spring', stiffness: 420, damping: 14, delay: 0.35 } } }}
          >
            <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 12.5 4.2 4.2L19 7" />
            </svg>
          </motion.span>
        )}
      </div>
      <p className={cx('mt-3 text-[12.5px] font-semibold leading-tight', isDone || isNow ? 'text-ink' : 'text-ink/55')}>{s.label}</p>
      {s.startDate && s.endDate && (
        <p className="tnum mt-1 text-[11px] text-ink/45">
          {formatDay(s.startDate)} – {formatDay(s.endDate)}
        </p>
      )}
      <span
        className={cx(
          'mt-1.5 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold',
          isDone && 'bg-emerald-500/15 text-emerald-400',
          isNow && 'bg-gold-500/15 text-gold-400',
          !isDone && !isNow && 'bg-ink/[0.06] text-ink/50',
        )}
      >
        {isDone ? 'Done' : isNow ? 'In progress' : 'Coming up'}
      </span>
    </motion.li>
  )
}
