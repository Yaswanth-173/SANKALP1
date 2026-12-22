const cx = (...parts) => parts.filter(Boolean).join(' ')
import { CartIcon, HammerIcon } from '../contractors/contractorIcons.jsx'
import {
  BudgetIcon,
  CalendarIcon,
  CompareIcon,
  ContractorsIcon,
  DashboardIcon,
  LogoutIcon,
  MaterialIcon,
  MessagesIcon,
  NotesIcon,
  ProgressIcon,
  ProjectsIcon,
  SettingsIcon,
  TaskTrackerIcon,
} from './icons.jsx'

/**
 * Line icons whose parts move: the menu, the dashboard cards and the build
 * stages each get their own small, meaningful motion (a coin drops into the
 * wallet, the hammer swings, the bars grow, the gear turns ...).
 *
 * Each moving part names its keyframes in --k (see "Animated icons" in
 * index.css). A part plays when an ancestor with `ai-host` is hovered, once
 * when an ancestor has `ai-play`, and on a calm repeat inside `ai-loop`.
 */

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

/** Props for one moving part: keyframes, start delay and optional origin/easing. */
const k = (name, delay = 0, extra = {}) => ({
  'data-k': name,
  style: { '--k': name, '--ai-d': `${delay}s`, ...extra },
})
const BOTTOM = { '--o': '50% 100%' }
const solid = { fill: 'currentColor', stroke: 'none' }

const DRAWINGS = {
  dashboard: () => (
    <>
      <rect x="4" y="4" width="6.5" height="8.5" rx="1.5" {...k('ai-pop', 0)} />
      <rect x="13.5" y="4" width="6.5" height="5" rx="1.5" {...k('ai-pop', 0.08)} />
      <rect x="13.5" y="12" width="6.5" height="8" rx="1.5" {...k('ai-pop', 0.16)} />
      <rect x="4" y="15.5" width="6.5" height="4.5" rx="1.5" {...k('ai-pop', 0.24)} />
    </>
  ),
  projects: () => (
    <>
      <path d="M4 21V7l8-4 8 4v14" />
      <path d="M10 21v-4.5h4V21M3 21h18" />
      {[
        [8, 9],
        [11.2, 9],
        [14.4, 9],
        [8, 12.4],
        [14.4, 12.4],
      ].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="1.7" height="1.7" rx="0.3" {...solid} {...k('ai-light', i * 0.09)} />
      ))}
    </>
  ),
  tasks: () => (
    <>
      <rect x="5" y="4.5" width="14" height="16.5" rx="2" />
      <path d="M9 3.2h6v2.6H9z" {...k('ai-hop')} />
      <path d="m8.6 12.4 2.1 2.1 4.4-4.4" pathLength="1" className="ai-dashed" {...k('ai-draw', 0.1)} />
      <path d="M8.5 17.6h7" />
    </>
  ),
  progress: () => (
    <>
      <path d="M4 20h16" />
      <path d="M7 18.5v-4.5" {...k('ai-grow', 0, BOTTOM)} />
      <path d="M12 18.5V8" {...k('ai-grow', 0.1, BOTTOM)} />
      <path d="M17 18.5V10.5" {...k('ai-grow', 0.2, BOTTOM)} />
    </>
  ),
  budget: () => (
    <>
      <g {...k('ai-squash', 0.14, BOTTOM)}>
        <rect x="3" y="7.5" width="18" height="12.5" rx="2.2" />
        <path d="M3 11.5h18" />
        <circle cx="16.5" cy="15.6" r="1.3" />
      </g>
      <circle cx="12" cy="4" r="2.1" className="ai-hidden" {...solid} {...k('ai-drop')} />
    </>
  ),
  materials: () => (
    <>
      <g {...k('ai-hop', 0.1)}>
        <path d="M4 8.5V17l8 4 8-4V8.5" />
        <path d="M12 12.5V21" />
      </g>
      <path d="M12 4.5 4 8.5l8 4 8-4-8-4Z" {...k('ai-lid')} />
    </>
  ),
  compare: () => (
    <>
      <g {...k('ai-up')}>
        <path d="M7 4v14M3 8l4-4 4 4" />
      </g>
      <g {...k('ai-down', 0.1)}>
        <path d="M17 6v14M13 16l4 4 4-4" />
      </g>
    </>
  ),
  people: () => (
    <>
      <g {...k('ai-hop')}>
        <path d="M4 21v-2a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4v2" />
        <circle cx="9" cy="8" r="3" />
      </g>
      <g {...k('ai-hop', 0.16)}>
        <path d="M16 21v-1.5a3.5 3.5 0 0 0-2-3.16M14.5 4.2a3 3 0 0 1 0 5.6" />
      </g>
    </>
  ),
  hammer: () => (
    <g {...k('ai-swing', 0, BOTTOM)}>
      <rect x="10.4" y="9" width="3.2" height="12" rx="1.4" {...solid} />
      <rect x="4.5" y="3.5" width="15" height="6" rx="1.8" {...solid} />
    </g>
  ),
  cart: () => (
    <>
      <g {...k('ai-roll', 0.12)}>
        <circle cx="9" cy="20" r="1.3" />
        <circle cx="17" cy="20" r="1.3" />
        <path d="M2.5 3h2l2.4 12.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 7H6" />
      </g>
      <rect x="11" y="1.5" width="4" height="3.4" rx="0.7" className="ai-hidden" {...solid} {...k('ai-drop')} />
    </>
  ),
  messages: () => (
    <>
      <path d="M4 5h16v11H8l-4 4V5Z" {...k('ai-wiggle', 0, { '--o': '0% 100%' })} />
      {[8.5, 12, 15.5].map((cx, i) => (
        <circle key={cx} cx={cx} cy="10.5" r="1" {...solid} {...k('ai-dot', 0.1 + i * 0.12)} />
      ))}
    </>
  ),
  calendar: () => (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17" />
      <path d="M8 3v4" {...k('ai-hop')} />
      <path d="M16 3v4" {...k('ai-hop', 0.08)} />
      <rect x="13.2" y="13" width="3.8" height="3.8" rx="0.7" {...solid} {...k('ai-flip', 0.16, { '--o': '50% 0%' })} />
    </>
  ),
  notes: () => (
    <>
      <path d="M6 3h9l4 4v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
      <path d="M14 3v4h4" />
      <path d="M8 8.5h3" pathLength="1" className="ai-dashed" {...k('ai-draw', 0)} />
      <path d="M8 12.5h8" pathLength="1" className="ai-dashed" {...k('ai-draw', 0.12)} />
      <path d="M8 16.5h8" pathLength="1" className="ai-dashed" {...k('ai-draw', 0.24)} />
    </>
  ),
  settings: () => (
    <g {...k('ai-spin', 0, { '--e': 'linear' })}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 13a7.97 7.97 0 0 0 0-2l2-1.5-2-3.4-2.4 1a8 8 0 0 0-1.7-1L14.8 3h-4l-.5 2.6a8 8 0 0 0-1.7 1l-2.4-1-2 3.4L6.2 11a7.97 7.97 0 0 0 0 2l-2 1.5 2 3.4 2.4-1a8 8 0 0 0 1.7 1l.5 2.6h4l.5-2.6a8 8 0 0 0 1.7-1l2.4 1 2-3.4-2-1.5Z" />
    </g>
  ),
  logout: () => (
    <>
      <path d="M9 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4" />
      <g {...k('ai-out')}>
        <path d="M16 17l5-5-5-5M21 12H9" />
      </g>
    </>
  ),

  /* Dashboard cards and lists */
  camera: () => (
    <>
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.5-2h5.6l1.5 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-9Z" />
      <circle cx="12" cy="13" r="3.2" {...k('ai-pop', 0.12)} />
      <circle cx="17.3" cy="9.7" r="1.7" className="ai-hidden" {...solid} {...k('ai-flash')} />
    </>
  ),
  truck: () => (
    <>
      <g {...k('ai-drive')}>
        <path d="M3 6.5h10V16H3zM13 9.5h4l3 3.5V16h-7" />
        <circle cx="7" cy="17.6" r="1.6" />
        <circle cx="16.5" cy="17.6" r="1.6" />
      </g>
      <path d="M0.8 9.5h1.4M0.4 12.5h1.8" className="ai-hidden" {...k('ai-fade', 0.04)} />
    </>
  ),
  hardhat: () => (
    <g {...k('ai-hop')}>
      <path d="M4.5 16.5a7.5 7.5 0 0 1 15 0" />
      <path d="M3 16.5h18v2.3H3zM10 9.6V7h4v2.6" />
    </g>
  ),
  flag: () => (
    <>
      <path d="M5.5 21V3.5" />
      <path d="M5.5 4h11l-2.2 4 2.2 4h-11" {...k('ai-wave', 0, { '--o': '0% 50%' })} />
    </>
  ),
  bell: () => (
    <g {...k('ai-ring', 0, { '--o': '50% 0%' })}>
      <path d="M6 8a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 12 6 8Z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </g>
  ),

  /* Build stages */
  foundation: () => (
    <>
      <rect x="3" y="16.5" width="18" height="3.5" rx="0.8" {...k('ai-pop', 0)} />
      <rect x="5.5" y="11.5" width="13" height="3.5" rx="0.8" {...k('ai-pop', 0.1)} />
      <rect x="8" y="6.5" width="8" height="3.5" rx="0.8" {...k('ai-pop', 0.2)} />
    </>
  ),
  plinth: () => (
    <>
      <path d="M3 20.5h18M4 5h16" />
      <path d="M7 19V6.5" {...k('ai-grow', 0, BOTTOM)} />
      <path d="M12 19V6.5" {...k('ai-grow', 0.1, BOTTOM)} />
      <path d="M17 19V6.5" {...k('ai-grow', 0.2, BOTTOM)} />
    </>
  ),
  walls: () => (
    <>
      <rect x="3" y="15.5" width="8.2" height="4.5" rx="0.7" {...k('ai-pop', 0)} />
      <rect x="12.8" y="15.5" width="8.2" height="4.5" rx="0.7" {...k('ai-pop', 0.08)} />
      <rect x="7.9" y="9.5" width="8.2" height="4.5" rx="0.7" {...k('ai-pop', 0.16)} />
      <rect x="10" y="3.5" width="4" height="4.5" rx="0.7" {...k('ai-pop', 0.24)} />
    </>
  ),
  electrical: () => <path d="M13 2.8 5 13.5h6l-1 7.7 8-10.7h-6l1-7.7Z" {...k('ai-zap')} />,
  plumbing: () => (
    <>
      <path d="M3.5 4.5v5M3.5 7h9a3 3 0 0 1 3 3v1.2M13 11.2h5" />
      <path d="M15.5 14.4s-1.7 2.1-1.7 3.3a1.7 1.7 0 0 0 3.4 0c0-1.2-1.7-3.3-1.7-3.3Z" {...k('ai-drip', 0.1)} />
    </>
  ),
  finishing: () => (
    <g {...k('ai-paint')}>
      <rect x="4" y="3.5" width="13" height="5" rx="1.5" />
      <path d="M17 6h2.5v5.2H11V14" />
      <rect x="9.6" y="14" width="2.8" height="7" rx="1" />
    </g>
  ),
  check: () => <path d="m5 12.5 4.2 4.2L19 7" pathLength="1" className="ai-dashed" {...k('ai-draw')} />,
}

// The menu passes its usual static icons; these are their moving versions.
const BY_ICON = new Map([
  [DashboardIcon, 'dashboard'],
  [ProjectsIcon, 'projects'],
  [TaskTrackerIcon, 'tasks'],
  [ProgressIcon, 'progress'],
  [BudgetIcon, 'budget'],
  [MaterialIcon, 'materials'],
  [CompareIcon, 'compare'],
  [ContractorsIcon, 'people'],
  [HammerIcon, 'hammer'],
  [CartIcon, 'cart'],
  [MessagesIcon, 'messages'],
  [CalendarIcon, 'calendar'],
  [NotesIcon, 'notes'],
  [SettingsIcon, 'settings'],
  [LogoutIcon, 'logout'],
])

/** A moving icon by name (`name`) or for one of the static menu icons (`icon`). */
export default function AnimatedIcon({ name, icon: Static, className = '', loop = false }) {
  const key = name || BY_ICON.get(Static)
  const Drawing = DRAWINGS[key]
  if (!Drawing) return Static ? <Static className={cx('ai-fallback', className)} aria-hidden="true" /> : null
  return (
    <svg {...base} className={cx('ai', loop && 'ai-loop', className)}>
      <Drawing />
    </svg>
  )
}
