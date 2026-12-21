import { useEffect, useState } from 'react'
import { motion, useScroll, useSpring } from 'framer-motion'
import { useNavigate } from 'react-router'
import LogoTilt from './LogoTilt.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { Magnetic } from './fx/interactive.jsx'

const LINKS = [
  { href: '#journey', label: 'How it works' },
  { href: '#platform', label: 'Platform' },
  { href: '#roles', label: "Who it's for" },
]

function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const navigate = useNavigate()
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.3 })

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,box-shadow] duration-500 ${
        scrolled
          ? 'border-b border-ink/5 bg-navy-950/75 shadow-[0_10px_40px_-20px_rgba(0,0,0,0.6)] backdrop-blur-xl'
          : 'border-b border-transparent bg-gradient-to-b from-navy-950/60 to-transparent'
      }`}
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-2.5 sm:px-8">
        <LogoTilt className="h-14 w-auto sm:h-[4.5rem]" />

        <ul className="hidden items-center gap-8 lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="group relative py-2 text-sm font-medium text-ink/75 transition-colors hover:text-ink">
                {l.label}
                <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-gradient-to-r from-gold-400 to-ember-400 transition-transform duration-300 ease-out group-hover:scale-x-100" />
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => navigate('/apply')}
            className="hidden whitespace-nowrap text-sm font-medium text-ink/75 transition-colors hover:text-gold-600 dark:hover:text-gold-400 sm:block"
          >
            For professionals
          </button>
          <Magnetic strength={0.2}>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="group relative overflow-hidden rounded-full border border-gold-500/60 px-4 py-2 text-sm font-semibold tracking-wide text-gold-600 transition-colors duration-300 hover:text-charcoal dark:text-gold-400 sm:px-6 sm:text-base"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-gold-400 to-gold-500 transition-transform duration-300 ease-out group-hover:translate-x-0" />
              <span className="relative whitespace-nowrap">Login / Sign In</span>
            </button>
          </Magnetic>
        </div>
      </nav>

      {/* Reading progress */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: progress }}
        className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-gold-500 via-gold-300 to-ember-400"
      />
    </motion.header>
  )
}

export default Navbar
