import { useMemo } from 'react'
import { getMonthMatrix, getWeekdayLabels, toDateKey } from '../../utils/date.js'
import { eventTypeConfig } from './eventTypes.js'
import { useTranslation } from '../../i18n/index.js'
import { appLocale } from '../../i18n/locale.js'

/**
 * Month view in the style of a desk calendar: ruled grid, the date in the
 * corner of each box and the day's entries written inside it.
 */
function CalendarGrid({ year, month, eventsByDate, selectedDate, onSelectDate, today }) {
  const { language } = useTranslation()
  const weekdayLabels = useMemo(() => getWeekdayLabels(language), [language])
  const weeks = getMonthMatrix(year, month)
  const todayKey = toDateKey(today)

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--app-line-strong)]">
      <div className="grid grid-cols-7 border-b border-[var(--app-line-strong)] bg-navy-950/60">
        {weekdayLabels.map((d, i) => (
          <span key={i} className="px-2 py-2 text-[11.5px] font-medium text-ink/50 sm:px-2.5">
            {d}
          </span>
        ))}
      </div>
      {/* Keyed by month, so the days cascade in again when the month changes. */}
      <div key={`${year}-${month}`} className="grid grid-cols-7 gap-px bg-[var(--app-line)]">
        {weeks.flat().map(({ date, inMonth }, cellIndex) => {
          const key = toDateKey(date)
          const dayEvents = eventsByDate[key] || []
          const isToday = key === todayKey
          const isSelected = key === selectedDate
          const weekend = date.getDay() === 0

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDate(key)}
              aria-pressed={isSelected}
              style={{ '--cell-i': cellIndex }}
              aria-label={`${date.toLocaleDateString(appLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${dayEvents.length ? `, ${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''}` : ''}`}
              className={`cal-cell group relative flex h-[74px] flex-col items-stretch gap-1 p-1 text-left outline-none transition-colors sm:h-[104px] sm:p-1.5 ${
                inMonth ? (weekend ? 'bg-navy-900/90' : 'bg-navy-900') : 'bg-navy-950'
              } ${isSelected ? 'z-[1] ring-2 ring-inset ring-gold-500' : 'hover:bg-navy-800'} focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-500`}
            >
              <span
                className={`tnum flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12.5px] transition-transform duration-300 group-hover:scale-110 ${
                  isToday ? 'home-pulse tone-gold bg-gold-500 font-semibold text-charcoal' : inMonth ? 'text-ink/80' : 'text-ink/30'
                }`}
              >
                {date.getDate()}
              </span>
              {dayEvents.length > 0 && (
                <span className="flex min-w-0 flex-col gap-0.5">
                  {/* Phones: coloured ticks. Larger screens: the entries themselves. */}
                  <span className="flex gap-0.5 px-1 sm:hidden">
                    {dayEvents.slice(0, 4).map((ev) => (
                      <span key={ev.id} className={`h-1.5 w-1.5 rounded-full ${eventTypeConfig(ev.type).color}`} />
                    ))}
                  </span>
                  {dayEvents.slice(0, 2).map((ev) => {
                    const cfg = eventTypeConfig(ev.type)
                    return (
                      <span
                        key={ev.id}
                        className={`cal-chip hidden min-w-0 items-center gap-1 rounded-[4px] py-px pl-1 pr-1.5 text-[11px] leading-4 sm:flex ${cfg.chip}`}
                      >
                        <span className={`h-3 w-[3px] shrink-0 rounded-full ${cfg.color}`} />
                        <span className="truncate">{ev.title}</span>
                      </span>
                    )
                  })}
                  {dayEvents.length > 2 && (
                    <span className="hidden px-1 text-[10.5px] font-medium text-ink/50 sm:block">+{dayEvents.length - 2} more</span>
                  )}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default CalendarGrid
