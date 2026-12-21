export const NOTE_COLORS = {
  gold: { bg: 'bg-gold-500/[0.07]', border: 'border-gold-500/30', accent: 'bg-gold-500', tape: 'bg-gold-500/70', label: 'Brass' },
  blue: { bg: 'bg-blue-500/[0.07]', border: 'border-blue-400/30', accent: 'bg-blue-500', tape: 'bg-blue-500/70', label: 'Steel' },
  teal: { bg: 'bg-teal-500/[0.07]', border: 'border-teal-400/30', accent: 'bg-teal-500', tape: 'bg-teal-500/70', label: 'Teal' },
  rose: { bg: 'bg-rose-500/[0.07]', border: 'border-rose-400/30', accent: 'bg-rose-500', tape: 'bg-rose-500/70', label: 'Clay' },
  violet: { bg: 'bg-violet-500/[0.07]', border: 'border-violet-400/30', accent: 'bg-violet-500', tape: 'bg-violet-500/70', label: 'Plum' },
}

export const NOTE_COLOR_LIST = Object.keys(NOTE_COLORS)

export const noteColorConfig = (color) => NOTE_COLORS[color] || NOTE_COLORS.gold
