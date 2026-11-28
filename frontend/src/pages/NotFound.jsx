import { Link } from 'react-router'
import Logo from '../components/Logo.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { roleHome } from '../utils/roleHome.js'

export default function NotFound() {
  const { status, user } = useAuth()
  const home = status === 'authenticated' ? roleHome(user?.role) : '/'

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-navy-950 px-4 text-center">
      <Logo />
      <p className="mt-10 font-display text-7xl font-extrabold text-gold-400">404</p>
      <h1 className="mt-3 font-display text-2xl font-bold text-ink">This page doesn't exist</h1>
      <p className="mt-2 max-w-sm text-sm text-ink/60">
        The link may be broken or the page may have moved.
      </p>
      <Link
        to={home}
        className="mt-8 inline-flex items-center gap-2 rounded-lg bg-gold-500 px-5 py-2.5 text-sm font-semibold text-charcoal transition hover:bg-gold-400"
      >
        <span aria-hidden="true">&larr;</span>
        {status === 'authenticated' ? 'Back to your dashboard' : 'Back to home'}
      </Link>
    </div>
  )
}
