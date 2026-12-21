import { motion } from 'framer-motion'
import { Link } from 'react-router'
import { MapPin } from 'lucide-react'
import LogoTilt from './LogoTilt.jsx'

const COLUMNS = [
  {
    title: 'Homeowners',
    links: [
      { to: '/signup', label: 'Create an account' },
      { to: '/login', label: 'Sign in' },
      { to: '/forgot-password', label: 'Reset password' },
    ],
  },
  {
    title: 'Professionals',
    links: [
      { to: '/apply?type=supervisor', label: 'Apply as a supervisor' },
      { to: '/apply?type=contractor', label: 'Apply as a contractor' },
      { to: '/apply?type=supplier', label: 'Apply as a supplier' },
      { to: '/login?as=supervisor', label: 'Sign in with your ID' },
    ],
  },
  {
    title: 'Sankalp',
    links: [
      { to: '/privacy', label: 'Privacy policy' },
      { to: '/status', label: 'System status' },
    ],
  },
]

function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-ink/10 bg-navy-950 px-5 pb-10 pt-16 sm:px-8">
      {/* line-drawn skyline along the top edge */}
      <svg aria-hidden="true" viewBox="0 0 1200 60" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 h-10 w-full text-gold-500/25">
        <path
          d="M0 59h80V40h30v19h40V22h24v-8h6v8h24v37h50V34h40v25h60V12l30-10 30 10v47h40V30h46v29h70V44h30v15h50V18h40v41h60V36h20V26h20v33h90V40h40v19h70V28h36v31h44V46h40v13h30"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="relative mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.8fr]"
      >
        <div className="flex flex-col items-start gap-4">
          <LogoTilt className="h-14 w-auto" entrance={false} />
          <p className="max-w-xs text-sm leading-relaxed text-ink/60">
            A digital construction ecosystem bringing planning, materials, professionals and site progress together in one
            connected platform.
          </p>
          <span className="inline-flex items-center gap-2 text-sm text-ink/70">
            <MapPin className="h-4 w-4 text-gold-600 dark:text-gold-400" />
            Andhra Pradesh, India
          </span>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="text-xs font-semibold uppercase tracking-[0.25em] text-ink/45">{col.title}</h3>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="group inline-flex items-center gap-2 text-sm text-ink/70 transition-colors hover:text-gold-600 dark:hover:text-gold-400"
                  >
                    <span className="h-px w-0 bg-current transition-all duration-300 group-hover:w-3" />
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </motion.div>

      <div className="relative mx-auto mt-12 flex max-w-6xl flex-col items-center justify-between gap-3 border-t border-ink/10 pt-6 text-xs text-ink/40 sm:flex-row">
        <p>© {new Date().getFullYear()} Sankalp. All rights reserved.</p>
        <p className="tracking-[0.3em] uppercase">Build smarter · Live better</p>
      </div>
    </footer>
  )
}

export default Footer
