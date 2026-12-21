import { motion } from 'framer-motion'

function DashboardBackground() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.1 }}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-navy-950"
    >
      {/* base atmosphere */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(37,99,235,0.12),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(234,180,36,0.06),_transparent_50%)]" />

      {/* blueprint grid */}
      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(96,165,250,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(96,165,250,0.6) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      {/* a few stars (dark theme only) */}
      <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMin slice" className="absolute inset-x-0 top-0 h-80 w-full" style={{ opacity: 'var(--star-opacity)' }}>
        {[[90, 60], [260, 140], [430, 40], [610, 110], [780, 30], [940, 150], [1120, 70], [350, 220], [700, 250], [1010, 260]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="1.2" fill="#dbe7ff" className="fx-twinkle" style={{ '--d': `${i * 0.7}s`, '--t': `${3 + (i % 4)}s` }} />
        ))}
      </svg>

      {/* crane line-art, upper right; the trolley and hook keep working */}
      <svg
        viewBox="0 0 400 300"
        className="absolute -right-10 -top-6 h-72 w-72 text-blue-400/20 sm:h-96 sm:w-96"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      >
        <path d="M60 280V60M60 60l170 22M60 72l170 18M60 60l-30 10M60 60V40l170 42M60 40l-30 30" />
        <path d="M150 280h60M120 200h120" strokeDasharray="4 5" />
        <g className="fx-trolley" style={{ '--travel': '80px' }}>
          <rect x="94" y="72" width="12" height="5" fill="currentColor" stroke="none" />
          <line x1="100" y1="78" x2="100" y2="150" />
          <path d="M100 150v4a3 3 0 1 1-3 3" />
          <rect x="82" y="160" width="36" height="5" fill="currentColor" stroke="none" />
        </g>
        <circle cx="60" cy="37" r="3" fill="#ef4444" stroke="none" className="fx-blink" />
      </svg>

      {/* glowing wave curves, bottom */}
      <svg
        viewBox="0 0 1200 300"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-56 w-full sm:h-72"
      >
        <path
          d="M0 200 C 200 120, 400 260, 600 180 S 1000 100, 1200 190"
          fill="none"
          stroke="#3b82f6"
          strokeOpacity="0.35"
          strokeWidth="2"
        />
        <path
          d="M0 200 C 200 120, 400 260, 600 180 S 1000 100, 1200 190"
          fill="none"
          stroke="#93c5fd"
          strokeOpacity="0.7"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="fx-flow"
        />
        <path
          d="M0 240 C 250 170, 450 280, 700 210 S 1050 150, 1200 230"
          fill="none"
          stroke="#eab424"
          strokeOpacity="0.12"
          strokeWidth="1.5"
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-40 bg-blue-500/10 blur-3xl" />
    </motion.div>
  )
}

export default DashboardBackground
