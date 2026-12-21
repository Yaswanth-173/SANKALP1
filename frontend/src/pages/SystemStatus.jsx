import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CheckCircle2, CircleDashed, Database, ImageUp, Loader2, Mail, RefreshCw, Server, XCircle } from 'lucide-react'
import Logo from '../components/Logo.jsx'
import { api, getErrorMessage } from '../lib/api.js'
import { appLocale } from '../i18n/locale.js'

const TONES = {
  pass: { icon: CheckCircle2, text: 'text-emerald-400', label: 'Operational', badge: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/30' },
  fail: { icon: XCircle, text: 'text-red-400', label: 'Unavailable', badge: 'bg-red-400/10 text-red-300 ring-red-400/30' },
  pending: { icon: CircleDashed, text: 'text-ink/50', label: 'Not configured', badge: 'bg-ink/5 text-ink/70 ring-ink/15' },
  loading: { icon: Loader2, text: 'text-ink/50 animate-spin', label: 'Checking', badge: 'bg-ink/5 text-ink/70 ring-ink/15' },
}

function StatusRow({ icon: Icon, title, detail, tone }) {
  const t = TONES[tone]
  const ToneIcon = t.icon
  return (
    <li className="flex items-center gap-4 px-5 py-4 sm:px-6">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-navy-700 text-gold-400">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink">{title}</p>
        <p className="text-sm text-ink/60 sm:truncate">{detail}</p>
      </div>
      <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${t.badge}`}>
        <ToneIcon className={`h-3.5 w-3.5 ${t.text}`} aria-hidden="true" />
        <span className="hidden sm:inline">{t.label}</span>
      </span>
    </li>
  )
}

function formatUptime(seconds) {
  if (seconds == null) return ''
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return h ? `${h}h ${m}m` : m ? `${m}m ${s}s` : `${s}s`
}

export default function SystemStatus() {
  const [result, setResult] = useState({ phase: 'loading', data: null, error: null, checkedAt: null })

  const runCheck = useCallback(async () => {
    setResult((r) => ({ ...r, phase: 'loading' }))
    try {
      const res = await api.get('/health')
      setResult({ phase: 'done', data: res.data.data, error: null, checkedAt: new Date() })
    } catch (err) {
      // A 503 still carries diagnostic data (API up, database down).
      setResult({
        phase: 'done',
        data: err.response?.data?.data ?? null,
        error: getErrorMessage(err, 'Could not reach the Sankalp API.'),
        checkedAt: new Date(),
      })
    }
  }, [])

  useEffect(() => {
    runCheck()
  }, [runCheck])

  const loading = result.phase === 'loading'
  const data = result.data
  const db = data?.database

  const apiTone = loading ? 'loading' : data ? 'pass' : 'fail'
  const dbTone = loading ? 'loading' : db?.ok ? 'pass' : 'fail'
  const emailTone = loading ? 'loading' : data?.integrations?.email === 'configured' ? 'pass' : 'pending'
  const uploadTone = loading ? 'loading' : data?.integrations?.fileUploads === 'configured' ? 'pass' : 'pending'
  const allCoreUp = apiTone === 'pass' && dbTone === 'pass'

  return (
    <div className="min-h-svh bg-navy-950">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-6 sm:px-6">
        <Link to="/"><Logo /></Link>
        <span className="text-sm font-medium text-ink/60">System status</span>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {loading ? 'Checking systems...' : allCoreUp ? 'All core systems operational' : 'Service disruption detected'}
        </h1>
        <p className="mt-2 text-ink/60">Live status of the Sankalp API and its MongoDB Atlas database.</p>

        {!loading && result.error && (
          <div role="alert" className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
            {result.error}
          </div>
        )}

        <div className="mt-8 overflow-hidden rounded-2xl border border-ink/10 bg-navy-900">
          <ul className="divide-y divide-ink/10">
            <StatusRow
              icon={Server}
              title="API server"
              tone={apiTone}
              detail={data ? `v${data.version} · ${data.environment} · up ${formatUptime(data.uptimeSeconds)}` : 'Express REST API'}
            />
            <StatusRow
              icon={Database}
              title="MongoDB Atlas"
              tone={dbTone}
              detail={db ? `${db.name ?? 'unknown database'} · ${db.state}${db.latencyMs != null ? ` · ${db.latencyMs} ms ping` : ''}` : 'Database connection'}
            />
            <StatusRow
              icon={Mail}
              title={`Email delivery${data?.integrations?.emailProvider ? ` (${{ gmail: 'Gmail SMTP', 'gmail-api': 'Gmail API', resend: 'Resend' }[data.integrations.emailProvider] ?? data.integrations.emailProvider})` : ''}`}
              tone={emailTone}
              detail="OTP verification, password reset and invite emails"
            />
            <StatusRow icon={ImageUp} title="File storage (Cloudinary)" tone={uploadTone} detail="Project images, progress photos and documents" />
          </ul>

          <div className="flex flex-col gap-3 border-t border-ink/10 bg-navy-800/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-sm text-ink/60">
              {result.checkedAt ? `Last checked ${result.checkedAt.toLocaleTimeString(appLocale())}` : 'Running first check...'}
            </p>
            <button
              type="button"
              onClick={runCheck}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-charcoal transition hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              {loading ? 'Checking' : 'Check again'}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
