export const EVENT_TYPES = [
  { value: 'site_visit', labelKey: 'eventTypes.siteVisit', color: 'bg-blue-500', text: 'text-blue-400', border: 'border-blue-400/30', chip: 'bg-blue-500/12 text-ink' },
  { value: 'delivery', labelKey: 'eventTypes.delivery', color: 'bg-teal-500', text: 'text-teal-400', border: 'border-teal-400/30', chip: 'bg-teal-500/12 text-ink' },
  { value: 'milestone', labelKey: 'eventTypes.milestone', color: 'bg-gold-500', text: 'text-gold-400', border: 'border-gold-400/30', chip: 'bg-gold-500/15 text-ink' },
  { value: 'other', labelKey: 'eventTypes.other', color: 'bg-ink/40', text: 'text-ink/70', border: 'border-ink/20', chip: 'bg-ink/[0.07] text-ink' },
]

export const eventTypeConfig = (type) => EVENT_TYPES.find((e) => e.value === type) || EVENT_TYPES[3]
