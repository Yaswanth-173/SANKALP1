import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router'
import DashboardShell from '../components/dashboard/DashboardShell.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import Spinner from '../components/Spinner.jsx'
import FormField from '../components/FormField.jsx'
import { ProjectsIcon } from '../components/dashboard/icons.jsx'
import { Badge, Button, Card, CardHeader, EmptyState, Meter, Stat, buttonClass } from '../components/app/ui.jsx'
import { usePreferences } from '../context/PreferencesContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { apiFetch } from '../utils/api.js'
import { uploadDocument, resolveFileUrl } from '../utils/upload.js'
import { supervisorNavItems } from '../utils/supervisorNav.js'
import { getSelectedProjectId, setSelectedProjectId as persistSelectedProjectId } from '../utils/selectedProject.js'
import { appLocale } from '../i18n/locale.js'
import AnimatedIcon from '../components/dashboard/AnimatedIcon.jsx'
import { CountUp } from '../components/home/homeFx.jsx'

// "Structure · Sri Traders · 16 Dec": each part is its own piece of text so the
// category can be shown in the chosen language while names stay as typed.
function Dotted({ parts }) {
  return parts.filter(Boolean).map((part, i) => (
    <span key={i}>
      {i > 0 && ' · '}
      <span>{part}</span>
    </span>
  ))
}

// The default 6 names created by ensureSchema.js — used only as a render
// placeholder before /api/budget-categories resolves, and as the fallback
// if that project has literally never had any category activity. The
// admin-managed list from the API is the actual source of truth (see
// `categoryNames` state below); this is not a hardcoded master list.
const DEFAULT_BUDGET_CATEGORIES = ['Foundation', 'Structure', 'Electrical', 'Plumbing', 'Finishing', 'Others']
const PAYMENT_MODES = ['cash', 'upi', 'card', 'bank_transfer']
const PAYMENT_LABEL = { cash: 'Cash', upi: 'UPI', card: 'Card', bank_transfer: 'Bank transfer' }

// Fixed colour per default stage, never cycled. Checked with a colour-blind
// simulation (protan / deutan / tritan) against the app's own card surfaces,
// dark #1b1a18 and light #fffefb: neighbouring slots stay at least 8.7 OKLab
// units apart in every simulation. Each colour is always shown next to its
// name and amount, so nobody has to tell stages apart by colour alone.
// A stage an admin adds beyond these six gets a neutral stone grey rather
// than a made-up hue.
const CATEGORY_COLORS = {
  dark: { Foundation: '#5a8ad8', Structure: '#e6c06a', Electrical: '#b06aa8', Plumbing: '#4fb39f', Finishing: '#d06a3a', Others: '#8e8a82' },
  light: { Foundation: '#3a74c0', Structure: '#a67812', Electrical: '#8a3678', Plumbing: '#2f9079', Finishing: '#b34a22', Others: '#6f6a62' },
}
const FALLBACK_CATEGORY_COLOR = { dark: '#b3ada3', light: '#948e84' }

function formatPrice(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString(appLocale(), { day: 'numeric', month: 'short', year: 'numeric' })
}

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'planner', label: 'Budget planner' },
  { key: 'reports', label: 'Reports' },
]

const fieldClass =
  'h-9 w-full rounded-lg border border-[var(--app-line-strong)] bg-navy-900 px-2.5 text-[13.5px] text-ink outline-none placeholder:text-ink/40 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 disabled:opacity-50'
const miniLabel = 'mb-1 block text-[12px] font-medium text-ink/60'

/**
 * One ruled line per stage: the outlined track is what was budgeted, the
 * brass fill is what has gone out, and anything beyond the budget shows in
 * brick red after a small gap. Amounts are written out on every row.
 */
function BudgetLedger({ categories }) {
  const max = Math.max(1, ...categories.map((c) => Math.max(c.budgetedAmount, c.spentAmount)))
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink/60">
        <span className="flex items-center gap-1.5"><span className="home-ledger-spent h-2.5 w-4 rounded-[3px] bg-ink/75" /> Spent</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-[3px] border border-[var(--app-line-strong)] bg-ink/[0.05]" /> Budget</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-[3px] bg-red-400" /> Over budget</span>
      </div>
      <ul className="-mx-2 space-y-1">
        {categories.map((c, i) => {
          const budgetW = (c.budgetedAmount / max) * 100
          const spentW = (Math.min(c.spentAmount, c.budgetedAmount) / max) * 100
          const overW = (Math.max(0, c.spentAmount - c.budgetedAmount) / max) * 100
          const pct = c.budgetedAmount > 0 ? Math.round((c.spentAmount / c.budgetedAmount) * 100) : null
          return (
            <li
              key={c.category}
              title={`${c.category}: ${formatPrice(c.spentAmount)} spent of ${formatPrice(c.budgetedAmount)} budgeted`}
              className="home-ledger-row rounded-lg px-2 py-2 transition-colors hover:bg-ink/[0.03]"
              style={{ '--row-d': `${i * 70}ms` }}
            >
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="font-medium text-ink/85">{c.category}</span>
                <span className="tnum whitespace-nowrap text-ink/50">
                  <span className="font-medium text-ink">{formatPrice(c.spentAmount)}</span> of {formatPrice(c.budgetedAmount)}
                  <span className={`ml-2 inline-block w-10 text-right ${pct > 100 ? 'font-medium text-red-400' : 'text-ink/45'}`}>{pct != null ? `${pct}%` : '—'}</span>
                </span>
              </div>
              <div className="relative mt-1.5 h-2.5">
                {budgetW > 0 && (
                  <div className="app-meter-fill absolute inset-y-0 left-0 rounded-[3px] border border-[var(--app-line-strong)] bg-ink/[0.05]" style={{ width: `${budgetW}%` }} />
                )}
                {spentW > 0 && (
                  <div className="app-meter-fill home-ledger-spent absolute inset-y-0 left-0 rounded-[3px] bg-ink/75 transition-[width] duration-700 ease-out" style={{ width: `${spentW}%` }} />
                )}
                {overW > 0 && (
                  <div
                    className="absolute inset-y-0 rounded-[3px] bg-red-400"
                    style={{ left: budgetW > 0 ? `calc(${budgetW}% + 2px)` : 0, width: `calc(${overW}% - ${budgetW > 0 ? 2 : 0}px)` }}
                  />
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ExpenseDonut({ categories, colors }) {
  const [hover, setHover] = useState(null)
  const total = categories.reduce((s, c) => s + c.spentAmount, 0)
  const size = 176
  const stroke = 22
  const r = (size - stroke) / 2
  const C = 2 * Math.PI * r
  let cumulative = 0

  if (total <= 0) {
    return <p className="py-10 text-center text-[13px] text-ink/50">Nothing spent yet. Add an expense to see where the money goes.</p>
  }

  const focus = hover ? categories.find((c) => c.category === hover) : null

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" onMouseLeave={() => setHover(null)} role="img" aria-label="Share of spending by stage">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" className="text-ink/[0.06]" strokeWidth={stroke} />
          {categories.filter((c) => c.spentAmount > 0).map((c) => {
            const frac = c.spentAmount / total
            const dash = Math.max(0, frac * C - 2)
            const offset = -cumulative
            cumulative += frac * C
            return (
              <circle
                key={c.category}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={colors[c.category]}
                strokeWidth={hover === c.category ? stroke + 4 : stroke}
                strokeDasharray={`${dash} ${C - dash}`}
                strokeDashoffset={offset}
                opacity={hover && hover !== c.category ? 0.35 : 1}
                onMouseEnter={() => setHover(c.category)}
                className="transition-[opacity,stroke-width] duration-150"
              />
            )
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <span className="text-[11.5px] text-ink/50">{focus ? focus.category : 'Total spent'}</span>
          <span className="tnum mt-0.5 text-[17px] font-semibold tracking-tight text-ink">{formatPrice(focus ? focus.spentAmount : total)}</span>
          {focus && <span className="tnum text-[11.5px] text-ink/50">{Math.round((focus.spentAmount / total) * 100)}% of spend</span>}
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-0.5" onMouseLeave={() => setHover(null)}>
        {categories.map((c) => {
          const pct = total > 0 ? Math.round((c.spentAmount / total) * 100) : 0
          return (
            <li
              key={c.category}
              onMouseEnter={() => setHover(c.spentAmount > 0 ? c.category : null)}
              className={`flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-[13px] transition-colors ${hover === c.category ? 'bg-ink/[0.05]' : ''}`}
            >
              <span className="flex min-w-0 items-center gap-2 text-ink/80">
                <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: colors[c.category] }} />
                <span className="truncate">{c.category}</span>
              </span>
              <span className="tnum whitespace-nowrap text-ink/60">
                {formatPrice(c.spentAmount)} <span className="inline-block w-9 text-right text-ink/40">{pct}%</span>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const expenseFormInitial = {
  category: '', subcategory: '', description: '', amount: '', paymentMode: 'cash', status: 'paid',
  expenseDate: new Date().toISOString().slice(0, 10), vendor: '', material: '', invoiceNumber: '', notes: '',
}

const filtersInitial = { dateFrom: '', dateTo: '', category: 'all', paymentMode: 'all', minAmount: '', maxAmount: '', status: 'all' }

// 75/90/100%+ thresholds, computed live from real spend vs budget — never
// stored, so there's no separate "already notified" state to manage and
// therefore no risk of duplicate alerts (the concern the spec calls out).
function budgetAlertFor(category) {
  if (!category.budgetedAmount) return null
  const pct = (category.spentAmount / category.budgetedAmount) * 100
  if (pct > 100) return { level: 'critical', text: `${category.category} expenses have exceeded the allocated budget by ${formatPrice(category.spentAmount - category.budgetedAmount)}.` }
  if (pct >= 100) return { level: 'critical', text: `${category.category} budget is fully utilized.` }
  if (pct >= 90) return { level: 'warning', text: `${category.category} budget is ${Math.round(pct)}% utilized.` }
  if (pct >= 75) return { level: 'notice', text: `${category.category} budget is ${Math.round(pct)}% utilized.` }
  return null
}

function BudgetExpensesPage() {
  const { theme } = usePreferences()
  const { user } = useAuth()
  const isCustomer = user?.role === 'customer'
  const roleSidebarProps = user?.role === 'supervisor' ? { navItems: supervisorNavItems } : undefined

  const [projects, setProjects] = useState([])
  const [projectsLoading, setProjectsLoading] = useState(true)
  const [selectedProjectId, setSelectedProjectId] = useState(null)

  // The admin-managed master list (GET /api/budget-categories) — the
  // frontend holds no hardcoded source of truth for what categories exist,
  // only this placeholder default shown for the instant before the real
  // list loads.
  const [categoryNames, setCategoryNames] = useState(DEFAULT_BUDGET_CATEGORIES)
  useEffect(() => {
    ;(async () => {
      try {
        const res = await apiFetch('/api/budget-categories')
        const names = (res.categories || []).map((c) => c.name)
        if (names.length) setCategoryNames(names)
      } catch {
        // Non-fatal — the placeholder default keeps the page usable.
      }
    })()
  }, [])

  const colors = useMemo(() => {
    const base = theme === 'light' ? CATEGORY_COLORS.light : CATEGORY_COLORS.dark
    const fallback = theme === 'light' ? FALLBACK_CATEGORY_COLOR.light : FALLBACK_CATEGORY_COLOR.dark
    const merged = { ...base }
    for (const name of categoryNames) if (!merged[name]) merged[name] = fallback
    return merged
  }, [theme, categoryNames])

  const [overview, setOverview] = useState(null)
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [tab, setTab] = useState('overview')
  const [showExpenseModal, setShowExpenseModal] = useState(false)
  const [expenseForm, setExpenseForm] = useState(expenseFormInitial)
  const [editingExpenseId, setEditingExpenseId] = useState(null)
  const [existingReceiptUrl, setExistingReceiptUrl] = useState(null)
  const [receiptFile, setReceiptFile] = useState(null)
  const [expenseError, setExpenseError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [toast, setToast] = useState(null)

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState(filtersInitial)
  const [filtersOpen, setFiltersOpen] = useState(false)

  // Debounced search — waits for a pause in typing before actually filtering.
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim().toLowerCase()), 300)
    return () => clearTimeout(t)
  }, [searchInput])

  const [plannerAmounts, setPlannerAmounts] = useState({})
  const [plannerTotalBudget, setPlannerTotalBudget] = useState('')
  const [savingPlanner, setSavingPlanner] = useState(false)

  useEffect(() => {
    ;(async () => {
      try {
        const res = await apiFetch('/api/projects')
        const list = res.projects || []
        setProjects(list)
        const remembered = getSelectedProjectId()
        const stillValid = list.find((p) => p.id === remembered)
        const next = stillValid ? stillValid.id : list[0]?.id
        if (next) {
          setSelectedProjectId(next)
          persistSelectedProjectId(next)
        }
      } catch (err) {
        setError(err.message)
      } finally {
        setProjectsLoading(false)
      }
    })()
  }, [])

  const loadBudget = async (projectId) => {
    if (!projectId) return
    setLoading(true)
    setError('')
    try {
      const [overviewRes, expensesRes] = await Promise.all([
        apiFetch(`/api/projects/${projectId}/budget`),
        apiFetch(`/api/projects/${projectId}/expenses`),
      ])
      const safeOverview = overviewRes?.categories
        ? overviewRes
        : { totalBudget: 0, totalSpent: 0, remaining: 0, totalExpenseCount: 0, categories: categoryNames.map((category) => ({ category, budgetedAmount: 0, spentAmount: 0 })), recentExpenses: [] }
      setOverview(safeOverview)
      setExpenses(expensesRes.expenses || [])
      setPlannerAmounts(Object.fromEntries(safeOverview.categories.map((c) => [c.category, String(c.budgetedAmount || '')])))
      setPlannerTotalBudget(safeOverview.totalBudget ? String(safeOverview.totalBudget) : '')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (selectedProjectId) loadBudget(selectedProjectId)
  }, [selectedProjectId])

  const showToast = (message) => {
    setToast(message)
    setTimeout(() => setToast(null), 3200)
  }

  const openAddExpense = () => {
    setEditingExpenseId(null)
    setExpenseForm({ ...expenseFormInitial, category: categoryNames[0] || '' })
    setExistingReceiptUrl(null)
    setReceiptFile(null)
    setExpenseError('')
    setShowExpenseModal(true)
  }

  const openEditExpense = (expense) => {
    setEditingExpenseId(expense.id)
    setExpenseForm({
      category: expense.category,
      subcategory: expense.subcategory || '',
      description: expense.description,
      amount: String(expense.amount),
      paymentMode: expense.paymentMode,
      status: expense.status,
      expenseDate: expense.expenseDate?.slice(0, 10) || new Date().toISOString().slice(0, 10),
      vendor: expense.vendor || '',
      material: expense.material || '',
      invoiceNumber: expense.invoiceNumber || '',
      notes: expense.notes || '',
    })
    setExistingReceiptUrl(expense.receiptUrl || null)
    setReceiptFile(null)
    setExpenseError('')
    setShowExpenseModal(true)
  }

  const handleSubmitExpense = async (e) => {
    e.preventDefault()
    if (submitting) return
    const amountNum = Number(expenseForm.amount)
    if (!expenseForm.description.trim() || !Number.isFinite(amountNum) || amountNum <= 0) {
      setExpenseError('Enter a description and a valid amount')
      return
    }
    setSubmitting(true)
    setExpenseError('')
    try {
      const receiptUrl = receiptFile ? await uploadDocument(selectedProjectId, receiptFile) : undefined
      const body = { ...expenseForm, amount: amountNum, receiptUrl }
      if (editingExpenseId) {
        await apiFetch(`/api/projects/${selectedProjectId}/expenses/${editingExpenseId}`, { method: 'PUT', body: JSON.stringify(body) })
        showToast('Expense updated')
      } else {
        await apiFetch(`/api/projects/${selectedProjectId}/expenses`, { method: 'POST', body: JSON.stringify(body) })
        showToast('Expense added')
      }
      setShowExpenseModal(false)
      setExpenseForm(expenseFormInitial)
      setEditingExpenseId(null)
      await loadBudget(selectedProjectId)
    } catch (err) {
      setExpenseError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteExpense = async (expenseId) => {
    setDeletingId(expenseId)
    try {
      await apiFetch(`/api/projects/${selectedProjectId}/expenses/${expenseId}`, { method: 'DELETE' })
      showToast('Expense deleted')
      await loadBudget(selectedProjectId)
    } catch (err) {
      showToast(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  const handleSavePlanner = async () => {
    setSavingPlanner(true)
    try {
      await apiFetch(`/api/projects/${selectedProjectId}/budget`, {
        method: 'PUT',
        body: JSON.stringify({
          categories: categoryNames.map((category) => ({ category, budgetedAmount: Number(plannerAmounts[category]) || 0 })),
          totalBudget: plannerTotalBudget !== '' ? Number(plannerTotalBudget) : undefined,
        }),
      })
      showToast('Budget updated')
      await loadBudget(selectedProjectId)
    } catch (err) {
      showToast(err.message)
    } finally {
      setSavingPlanner(false)
    }
  }

  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      if (search) {
        const haystack = `${e.description} ${e.vendor || ''} ${e.invoiceNumber || ''} ${e.category} ${e.material || ''} ${e.subcategory || ''}`.toLowerCase()
        if (!haystack.includes(search)) return false
      }
      if (filters.category !== 'all' && e.category !== filters.category) return false
      if (filters.paymentMode !== 'all' && e.paymentMode !== filters.paymentMode) return false
      if (filters.status !== 'all' && e.status !== filters.status) return false
      if (filters.dateFrom && e.expenseDate < filters.dateFrom) return false
      if (filters.dateTo && e.expenseDate > filters.dateTo) return false
      if (filters.minAmount !== '' && e.amount < Number(filters.minAmount)) return false
      if (filters.maxAmount !== '' && e.amount > Number(filters.maxAmount)) return false
      return true
    })
  }, [expenses, search, filters])

  // Category-level "budget vs actual" report, straight from the same live
  // numbers the charts use.
  const handleExportReportCsv = () => {
    if (!overview) return
    const header = ['Category', 'Budgeted', 'Spent', 'Remaining', 'Percent Used']
    const rows = overview.categories.map((c) => [
      c.category, c.budgetedAmount, c.spentAmount, c.budgetedAmount - c.spentAmount,
      c.budgetedAmount > 0 ? `${Math.round((c.spentAmount / c.budgetedAmount) * 100)}%` : 'n/a',
    ])
    rows.push(['TOTAL', overview.totalBudget, overview.totalSpent, overview.remaining,
      overview.totalBudget > 0 ? `${Math.round((overview.totalSpent / overview.totalBudget) * 100)}%` : 'n/a'])
    const csv = [header, ...rows].map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `budget-report-${selectedProjectId}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // PDF via the browser's own print-to-PDF rather than pulling in a PDF
  // library — same output, no extra dependency.
  const handleExportReportPdf = () => window.print()

  const handleExportCsv = () => {
    const header = ['Date', 'Category', 'Description', 'Amount', 'Payment Mode', 'Status', 'Vendor', 'Invoice Number']
    const rows = filteredExpenses.map((e) => [
      e.expenseDate, e.category, `"${e.description.replace(/"/g, '""')}"`, e.amount, e.paymentMode, e.status,
      `"${(e.vendor || '').replace(/"/g, '""')}"`, e.invoiceNumber || '',
    ])
    const csv = [header, ...rows].map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `expenses-${selectedProjectId}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const reportStats = useMemo(() => {
    if (!overview || expenses.length === 0) return null
    const byCategory = [...overview.categories].sort((a, b) => b.spentAmount - a.spentAmount)
    const topCategory = byCategory[0]
    const paidCount = expenses.filter((e) => e.status === 'paid').length
    const pendingCount = expenses.filter((e) => e.status === 'pending').length
    const avgAmount = expenses.reduce((s, e) => s + e.amount, 0) / expenses.length
    const overBudget = overview.categories.filter((c) => c.budgetedAmount > 0 && c.spentAmount > c.budgetedAmount)
    const utilization = overview.totalBudget > 0 ? Math.round((overview.totalSpent / overview.totalBudget) * 100) : null
    return { topCategory, paidCount, pendingCount, avgAmount, overBudget, utilization }
  }, [overview, expenses])

  const alerts = overview ? overview.categories.map(budgetAlertFor).filter(Boolean) : []
  const pendingCount = expenses.filter((e) => e.status === 'pending').length
  const utilization = overview?.totalBudget > 0 ? Math.round((overview.totalSpent / overview.totalBudget) * 100) : null
  const activeFilterCount = Object.entries(filters).filter(([k, v]) => v !== filtersInitial[k]).length
  const allocated = categoryNames.reduce((s, c) => s + (Number(plannerAmounts[c]) || 0), 0)
  const totalBudgetNum = Number(plannerTotalBudget) || 0
  const pageSubtitle = 'Plan what each stage of the build should cost, then record every payment as it goes out.'

  if (!projectsLoading && projects.length === 0) {
    return (
      <DashboardShell sidebarProps={roleSidebarProps}>
        <DashboardHeader title="Budget & expenses" subtitle={pageSubtitle} />
        <Card className="max-w-2xl">
          <EmptyState
            icon={ProjectsIcon}
            title={isCustomer ? 'No project yet' : 'No projects assigned yet'}
            action={isCustomer && <Button to="/dashboard/projects" variant="primary">Create a project</Button>}
          >
            {isCustomer
              ? 'Create a project for your house first, then set its budget here.'
              : 'The budget appears here once a homeowner adds you to their project.'}
          </EmptyState>
        </Card>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell sidebarProps={roleSidebarProps}>
      <DashboardHeader
        title="Budget & expenses"
        subtitle={pageSubtitle}
        actions={
          <>
            <Button variant="secondary" onClick={handleExportCsv} disabled={filteredExpenses.length === 0}>
              Export CSV
            </Button>
            <Button variant="primary" onClick={openAddExpense} disabled={!selectedProjectId}>
              <PlusGlyph /> Add expense
            </Button>
          </>
        }
      />

      {projectsLoading ? (
        <div className="flex justify-center py-24"><Spinner className="h-6 w-6 text-ink/40" /></div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            {projects.length > 1 ? (
              <label className="flex items-center gap-2 text-[13px] text-ink/60">
                Project
                <select
                  value={selectedProjectId || ''}
                  onChange={(e) => { setSelectedProjectId(e.target.value); persistSelectedProjectId(e.target.value) }}
                  className="h-9 rounded-lg border border-[var(--app-line-strong)] bg-navy-900 px-2.5 text-[13.5px] font-medium text-ink outline-none focus:border-gold-500"
                >
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            ) : (
              <p className="text-[13px] text-ink/55">Project <span className="ml-1 font-medium text-ink">{projects[0]?.name}</span></p>
            )}
          </div>

          {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

          {loading || !overview ? (
            <div className="flex justify-center py-24"><Spinner className="h-6 w-6 text-ink/40" /></div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  {
                    key: 'budget',
                    ai: 'budget',
                    tone: 'tone-gold',
                    stat: <Stat label="Total budget" value={<CountUp value={overview.totalBudget} format={formatPrice} />} sub={overview.totalBudget ? 'Set in the budget planner' : 'Not set yet'} />,
                  },
                  {
                    key: 'spent',
                    ai: 'cart',
                    tone: utilization > 100 ? 'tone-rose' : 'tone-ember',
                    stat: (
                      <Stat label="Spent so far" value={<CountUp value={overview.totalSpent} format={formatPrice} />} sub={utilization != null ? `${utilization}% of the budget` : 'No budget to compare with'}>
                        {utilization != null && <Meter className="mt-2.5" value={utilization} tone={utilization > 100 ? 'brick' : 'brass'} label="Share of budget spent" />}
                      </Stat>
                    ),
                  },
                  {
                    key: 'left',
                    ai: 'flag',
                    tone: overview.remaining < 0 ? 'tone-rose' : 'tone-mint',
                    stat: (
                      <Stat
                        label={overview.remaining < 0 ? 'Over budget by' : 'Left to spend'}
                        value={<span className={overview.remaining < 0 ? 'text-red-400' : ''}><CountUp value={Math.abs(overview.remaining)} format={formatPrice} /></span>}
                        sub={overview.remaining < 0 ? 'Spending has passed the budget' : 'Budget minus everything spent'}
                      />
                    ),
                  },
                  {
                    key: 'count',
                    ai: 'notes',
                    tone: 'tone-sky',
                    stat: <Stat label="Expenses recorded" value={<CountUp value={overview.totalExpenseCount} />} sub={pendingCount ? `${pendingCount} still to be paid` : 'All paid'} />,
                  },
                ].map((tile, i) => (
                  <motion.div
                    key={tile.key}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                    className={`home-tile ai-host ${tile.tone} relative rounded-xl border border-[var(--app-line)] bg-navy-900 p-4 shadow-[var(--app-shadow)] sm:p-5`}
                  >
                    <span className="home-bubble absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-lg">
                      <AnimatedIcon name={tile.ai} className="h-4 w-4" />
                    </span>
                    {tile.stat}
                  </motion.div>
                ))}
              </div>

              <div className="mt-5 flex items-end justify-between gap-4 border-b border-[var(--app-line)]">
                <div role="tablist" aria-label="Budget sections" className="-mb-px flex gap-1 overflow-x-auto">
                  {TABS.map((t) => (
                    <button
                      key={t.key}
                      role="tab"
                      aria-selected={tab === t.key}
                      onClick={() => setTab(t.key)}
                      className={`relative shrink-0 whitespace-nowrap px-3 pb-2.5 pt-1 text-[13.5px] font-medium transition-colors ${
                        tab === t.key ? 'text-ink' : 'text-ink/55 hover:text-ink'
                      }`}
                    >
                      {t.label}
                      {t.key === 'expenses' && <span className="tnum ml-1.5 rounded bg-ink/[0.07] px-1.5 py-px text-[11.5px] text-ink/60">{expenses.length}</span>}
                      {tab === t.key && (
                        <motion.span layoutId="budget-tab" className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-gold-500" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
                      )}
                    </button>
                  ))}
                </div>
                <Link to="/dashboard/cost-comparison" className="mb-2.5 hidden shrink-0 text-[13px] font-medium text-ink/60 hover:text-ink hover:underline sm:block">
                  Compare material prices
                </Link>
              </div>

              <div className="mt-5">
                {tab === 'overview' && (
                  <div className="space-y-5">
                    {alerts.length > 0 && (
                      <Card className="divide-y divide-[var(--app-line)]">
                        {alerts.map((a, i) => (
                          <div key={i} className="flex items-start gap-3 px-4 py-3 text-[13px] sm:px-5">
                            <Badge tone={a.level === 'critical' ? 'brick' : a.level === 'warning' ? 'ochre' : 'brass'}>
                              {a.level === 'critical' ? 'Over' : a.level === 'warning' ? 'Nearly used' : 'Heads up'}
                            </Badge>
                            <span className="text-ink/80">{a.text}</span>
                          </div>
                        ))}
                      </Card>
                    )}
                    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                      <Card>
                        <CardHeader title="Budget by stage" hint="What has gone out against what you planned" />
                        <div className="px-3 py-4 sm:px-5"><BudgetLedger categories={overview.categories} /></div>
                      </Card>
                      <Card>
                        <CardHeader title="Where the money went" hint="Share of everything spent so far" />
                        <div className="p-4 sm:p-5"><ExpenseDonut categories={overview.categories} colors={colors} /></div>
                      </Card>
                    </div>
                    {expenses.length > 0 && (
                      <Card>
                        <CardHeader
                          title="Latest payments"
                          action={<button onClick={() => setTab('expenses')} className="text-[13px] font-medium text-ink/60 hover:text-ink hover:underline">See all</button>}
                        />
                        <ul className="divide-y divide-[var(--app-line)]">
                          {[...expenses].sort((a, b) => String(b.expenseDate || '').localeCompare(String(a.expenseDate || ''))).slice(0, 5).map((e) => (
                            <li key={e.id} className="flex items-center gap-3 px-4 py-2.5 text-[13px] sm:px-5">
                              <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: colors[e.category] }} />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-medium text-ink/90">{e.description}</p>
                                <p className="truncate text-[12px] text-ink/50"><Dotted parts={[e.category, e.vendor, formatDate(e.expenseDate)]} /></p>
                              </div>
                              {e.status === 'pending' && <Badge tone="ochre">To pay</Badge>}
                              <span className="tnum w-24 shrink-0 text-right font-semibold text-ink">{formatPrice(e.amount)}</span>
                            </li>
                          ))}
                        </ul>
                      </Card>
                    )}
                  </div>
                )}

                {tab === 'expenses' && (
                  <Card>
                    <div className="flex flex-wrap items-center gap-2 border-b border-[var(--app-line)] px-4 py-3 sm:px-5">
                      <div className="relative min-w-[200px] flex-1 sm:max-w-sm">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true">
                          <circle cx="11" cy="11" r="6.5" /><path strokeLinecap="round" d="m20 20-4.2-4.2" />
                        </svg>
                        <input
                          value={searchInput}
                          onChange={(e) => setSearchInput(e.target.value)}
                          placeholder="Search description, vendor or invoice"
                          aria-label="Search expenses"
                          className={`${fieldClass} pl-8`}
                        />
                      </div>
                      <Button variant={filtersOpen || activeFilterCount ? 'secondary' : 'ghost'} onClick={() => setFiltersOpen((v) => !v)} aria-expanded={filtersOpen}>
                        Filters
                        {activeFilterCount > 0 && <span className="tnum rounded bg-gold-500/20 px-1.5 text-xs font-semibold text-gold-400">{activeFilterCount}</span>}
                      </Button>
                      <span className="tnum ml-auto text-[12.5px] text-ink/50">Showing {filteredExpenses.length} of {expenses.length}</span>
                    </div>

                    {filtersOpen && (
                      <div className="grid grid-cols-2 gap-3 border-b border-[var(--app-line)] bg-navy-950/40 px-4 py-4 sm:grid-cols-4 sm:px-5">
                        <div>
                          <label htmlFor="f-from" className={miniLabel}>From</label>
                          <input id="f-from" type="date" value={filters.dateFrom} onChange={(e) => setFilters((p) => ({ ...p, dateFrom: e.target.value }))} className={fieldClass} />
                        </div>
                        <div>
                          <label htmlFor="f-to" className={miniLabel}>To</label>
                          <input id="f-to" type="date" value={filters.dateTo} onChange={(e) => setFilters((p) => ({ ...p, dateTo: e.target.value }))} className={fieldClass} />
                        </div>
                        <div>
                          <label htmlFor="f-stage" className={miniLabel}>Stage</label>
                          <select id="f-stage" value={filters.category} onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))} className={fieldClass}>
                            <option value="all">All stages</option>
                            {categoryNames.map((c) => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </div>
                        <div>
                          <label htmlFor="f-mode" className={miniLabel}>Paid by</label>
                          <select id="f-mode" value={filters.paymentMode} onChange={(e) => setFilters((p) => ({ ...p, paymentMode: e.target.value }))} className={fieldClass}>
                            <option value="all">Any method</option>
                            {PAYMENT_MODES.map((m) => <option key={m} value={m}>{PAYMENT_LABEL[m]}</option>)}
                          </select>
                        </div>
                        <div>
                          <label htmlFor="f-min" className={miniLabel}>Min amount (₹)</label>
                          <input id="f-min" type="number" inputMode="numeric" value={filters.minAmount} onChange={(e) => setFilters((p) => ({ ...p, minAmount: e.target.value }))} className={fieldClass} />
                        </div>
                        <div>
                          <label htmlFor="f-max" className={miniLabel}>Max amount (₹)</label>
                          <input id="f-max" type="number" inputMode="numeric" value={filters.maxAmount} onChange={(e) => setFilters((p) => ({ ...p, maxAmount: e.target.value }))} className={fieldClass} />
                        </div>
                        <div>
                          <label htmlFor="f-status" className={miniLabel}>Status</label>
                          <select id="f-status" value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className={fieldClass}>
                            <option value="all">Paid and to pay</option>
                            <option value="paid">Paid</option>
                            <option value="pending">To pay</option>
                          </select>
                        </div>
                        <div className="flex items-end">
                          <Button variant="ghost" className="w-full" onClick={() => setFilters(filtersInitial)} disabled={!activeFilterCount}>Clear filters</Button>
                        </div>
                      </div>
                    )}

                    {expenses.length === 0 ? (
                      <EmptyState title="No expenses yet" action={<Button variant="primary" onClick={openAddExpense}>Add the first expense</Button>}>
                        Record cement, steel, labour and every other payment so you always know where the budget stands.
                      </EmptyState>
                    ) : filteredExpenses.length === 0 ? (
                      <p className="px-5 py-12 text-center text-[13px] text-ink/50">No expenses match these filters.</p>
                    ) : (
                      <div className="relative overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left text-[13px]">
                          <thead className="text-[12px] text-ink/50">
                            <tr className="border-b border-[var(--app-line)]">
                              <th className="px-4 py-2.5 font-medium sm:pl-5">Date</th>
                              <th className="px-3 py-2.5 font-medium">Description</th>
                              <th className="px-3 py-2.5 font-medium">Stage</th>
                              <th className="px-3 py-2.5 font-medium">Paid by</th>
                              <th className="px-3 py-2.5 font-medium">Status</th>
                              <th className="px-3 py-2.5 text-right font-medium">Amount</th>
                              <th className="px-4 py-2.5 sm:pr-5"><span className="sr-only">Actions</span></th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--app-line)]">
                            {filteredExpenses.map((e) => (
                              <tr key={e.id} className="align-top transition-colors hover:bg-ink/[0.025]">
                                <td className="tnum whitespace-nowrap px-4 py-3 text-ink/60 sm:pl-5">{formatDate(e.expenseDate)}</td>
                                <td className="px-3 py-3">
                                  <p className="font-medium text-ink/90">{e.description}</p>
                                  {(e.vendor || e.invoiceNumber || e.material) && (
                                    <p className="mt-0.5 text-[12px] text-ink/50"><Dotted parts={[e.vendor, e.material, e.invoiceNumber && `Invoice ${e.invoiceNumber}`]} /></p>
                                  )}
                                </td>
                                <td className="whitespace-nowrap px-3 py-3">
                                  <span className="inline-flex items-center gap-1.5 text-ink/75">
                                    <span className="h-2 w-2 rounded-[2px]" style={{ background: colors[e.category] }} />
                                    {e.category}
                                  </span>
                                </td>
                                <td className="whitespace-nowrap px-3 py-3 text-ink/60">{PAYMENT_LABEL[e.paymentMode] || e.paymentMode}</td>
                                <td className="px-3 py-3">
                                  <Badge tone={e.status === 'paid' ? 'moss' : 'ochre'}>{e.status === 'paid' ? 'Paid' : 'To pay'}</Badge>
                                </td>
                                <td className="tnum whitespace-nowrap px-3 py-3 text-right font-semibold text-ink">{formatPrice(e.amount)}</td>
                                <td className="whitespace-nowrap px-4 py-3 text-right sm:pr-5">
                                  <div className="flex items-center justify-end gap-3 text-[12.5px] font-medium">
                                    {e.receiptUrl && (
                                      <a href={resolveFileUrl(e.receiptUrl)} target="_blank" rel="noreferrer" className="text-ink/60 hover:text-ink hover:underline">Receipt</a>
                                    )}
                                    <button onClick={() => openEditExpense(e)} className="text-ink/60 hover:text-ink hover:underline">Edit</button>
                                    {isCustomer && (
                                      <button onClick={() => handleDeleteExpense(e.id)} disabled={deletingId === e.id} className="text-red-400 hover:underline disabled:opacity-50">
                                        {deletingId === e.id ? 'Deleting…' : 'Delete'}
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="border-t border-[var(--app-line-strong)] text-[13px]">
                              <td colSpan={5} className="px-4 py-3 font-medium text-ink/70 sm:pl-5">Total of the {filteredExpenses.length} shown</td>
                              <td className="tnum whitespace-nowrap px-3 py-3 text-right font-semibold text-ink">{formatPrice(filteredExpenses.reduce((s, e) => s + e.amount, 0))}</td>
                              <td />
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    )}
                  </Card>
                )}

                {tab === 'planner' && (
                  <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
                    <Card>
                      <CardHeader title="Plan each stage" hint="Type how much you expect each stage to cost" />
                      <div className="p-4 sm:p-5">
                        {!isCustomer && (
                          <p className="mb-4 rounded-lg bg-ink/[0.05] px-3 py-2 text-[13px] text-ink/60">Only the homeowner can change the plan. You can still see how spending compares.</p>
                        )}
                        <div className="max-w-xs">
                          <FormField variant="app" id="totalBudget" label="Total project budget (₹)" type="number" value={plannerTotalBudget} onChange={(e) => setPlannerTotalBudget(e.target.value)} placeholder="e.g. 1500000" disabled={!isCustomer} />
                        </div>
                        <ul className="mt-5 divide-y divide-[var(--app-line)] border-y border-[var(--app-line)]">
                          {categoryNames.map((category) => {
                            const spent = overview.categories.find((c) => c.category === category)?.spentAmount || 0
                            const budgeted = Number(plannerAmounts[category]) || 0
                            const pct = budgeted > 0 ? Math.round((spent / budgeted) * 100) : 0
                            return (
                              <li key={category} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                                <div className="min-w-[150px] flex-1">
                                  <p className="flex items-center gap-2 text-[13.5px] font-medium text-ink">
                                    <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: colors[category] }} /> {category}
                                  </p>
                                  <p className="tnum mt-0.5 text-[12px] text-ink/50">{formatPrice(spent)} spent{budgeted > 0 && ` · ${pct}% used`}</p>
                                  {budgeted > 0 && <Meter className="mt-1.5 max-w-[220px]" value={pct} tone={pct > 100 ? 'brick' : 'brass'} label={`${category} budget used`} />}
                                </div>
                                <label className="relative w-36 shrink-0">
                                  <span className="sr-only">{category} budget in rupees</span>
                                  <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[13px] text-ink/45">₹</span>
                                  <input
                                    type="number"
                                    inputMode="numeric"
                                    value={plannerAmounts[category] || ''}
                                    onChange={(e) => setPlannerAmounts((p) => ({ ...p, [category]: e.target.value }))}
                                    disabled={!isCustomer}
                                    className={`${fieldClass} tnum pl-6 text-right`}
                                    placeholder="0"
                                  />
                                </label>
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    </Card>
                    <Card className="p-5 lg:sticky lg:top-20">
                      <h2 className="text-[13.5px] font-semibold text-ink">Plan check</h2>
                      <dl className="mt-3 space-y-2 text-[13px]">
                        <div className="flex justify-between"><dt className="text-ink/60">Total budget</dt><dd className="tnum font-medium text-ink">{formatPrice(totalBudgetNum)}</dd></div>
                        <div className="flex justify-between"><dt className="text-ink/60">Shared out to stages</dt><dd className="tnum font-medium text-ink">{formatPrice(allocated)}</dd></div>
                        <div className="flex justify-between border-t border-[var(--app-line)] pt-2">
                          <dt className="text-ink/60">{allocated > totalBudgetNum ? 'Over the total by' : 'Not yet given a stage'}</dt>
                          <dd className={`tnum font-semibold ${allocated > totalBudgetNum ? 'text-red-400' : 'text-ink'}`}>{formatPrice(Math.abs(totalBudgetNum - allocated))}</dd>
                        </div>
                      </dl>
                      {totalBudgetNum > 0 && <Meter className="mt-3" value={(allocated / totalBudgetNum) * 100} tone={allocated > totalBudgetNum ? 'brick' : 'steel'} label="Share of budget given to stages" />}
                      {isCustomer && (
                        <Button variant="primary" className="mt-5 w-full" onClick={handleSavePlanner} disabled={savingPlanner}>
                          {savingPlanner && <Spinner className="h-4 w-4" />}
                          Save budget
                        </Button>
                      )}
                    </Card>
                  </div>
                )}

                {tab === 'reports' && (
                  !reportStats ? (
                    <Card><EmptyState title="No report yet">Add an expense to see how spending compares with the plan.</EmptyState></Card>
                  ) : (
                    <div className="space-y-5">
                      <Card>
                        <CardHeader
                          title="Budget against actual spend"
                          action={
                            <>
                              <Button size="sm" variant="secondary" onClick={handleExportReportCsv}>Download CSV</Button>
                              <Button size="sm" variant="ghost" onClick={handleExportReportPdf}>Print / PDF</Button>
                            </>
                          }
                        />
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[560px] text-left text-[13px]">
                            <thead className="text-[12px] text-ink/50">
                              <tr className="border-b border-[var(--app-line)]">
                                <th className="px-4 py-2.5 font-medium sm:pl-5">Stage</th>
                                <th className="px-3 py-2.5 text-right font-medium">Budgeted</th>
                                <th className="px-3 py-2.5 text-right font-medium">Spent</th>
                                <th className="px-3 py-2.5 text-right font-medium">Remaining</th>
                                <th className="px-4 py-2.5 text-right font-medium sm:pr-5">Used</th>
                              </tr>
                            </thead>
                            <tbody className="tnum divide-y divide-[var(--app-line)]">
                              {overview.categories.map((c) => {
                                const remaining = c.budgetedAmount - c.spentAmount
                                const pct = c.budgetedAmount > 0 ? Math.round((c.spentAmount / c.budgetedAmount) * 100) : null
                                return (
                                  <tr key={c.category}>
                                    <td className="px-4 py-2.5 sm:pl-5">
                                      <span className="inline-flex items-center gap-2 font-medium text-ink/85">
                                        <span className="h-2 w-2 rounded-[2px]" style={{ background: colors[c.category] }} />{c.category}
                                      </span>
                                    </td>
                                    <td className="px-3 py-2.5 text-right text-ink/65">{formatPrice(c.budgetedAmount)}</td>
                                    <td className="px-3 py-2.5 text-right font-medium text-ink">{formatPrice(c.spentAmount)}</td>
                                    <td className={`px-3 py-2.5 text-right ${remaining < 0 ? 'font-medium text-red-400' : 'text-ink/65'}`}>{remaining < 0 ? '−' : ''}{formatPrice(Math.abs(remaining))}</td>
                                    <td className="px-4 py-2.5 text-right text-ink/65 sm:pr-5">{pct != null ? `${pct}%` : '—'}</td>
                                  </tr>
                                )
                              })}
                            </tbody>
                            <tfoot className="tnum">
                              <tr className="border-t border-[var(--app-line-strong)] font-semibold text-ink">
                                <td className="px-4 py-3 sm:pl-5">Total</td>
                                <td className="px-3 py-3 text-right">{formatPrice(overview.totalBudget)}</td>
                                <td className="px-3 py-3 text-right">{formatPrice(overview.totalSpent)}</td>
                                <td className={`px-3 py-3 text-right ${overview.remaining < 0 ? 'text-red-400' : ''}`}>{overview.remaining < 0 ? '−' : ''}{formatPrice(Math.abs(overview.remaining))}</td>
                                <td className="px-4 py-3 text-right sm:pr-5">{reportStats.utilization != null ? `${reportStats.utilization}%` : '—'}</td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      </Card>
                      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[var(--app-line)] bg-[var(--app-line)] sm:grid-cols-3">
                        {[
                          { label: 'Biggest stage so far', value: reportStats.topCategory?.category || '—', sub: reportStats.topCategory ? formatPrice(reportStats.topCategory.spentAmount) : '' },
                          { label: 'Average payment', value: formatPrice(reportStats.avgAmount) },
                          { label: 'Stages over budget', value: reportStats.overBudget.length, sub: reportStats.overBudget.map((c) => c.category).join(', ') || 'None' },
                          { label: 'Paid', value: reportStats.paidCount },
                          { label: 'Still to pay', value: reportStats.pendingCount },
                          { label: 'Budget used', value: reportStats.utilization != null ? `${reportStats.utilization}%` : 'No budget set' },
                        ].map((r) => (
                          <div key={r.label} className="bg-navy-900 p-4">
                            <Stat label={r.label} value={r.value} sub={r.sub} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>
            </>
          )}
        </>
      )}

      <AnimatePresence>
        {showExpenseModal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowExpenseModal(false)} className="fixed inset-0 z-40 bg-black/50" />
            <motion.form
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.16 }}
              onSubmit={handleSubmitExpense}
              role="dialog"
              aria-modal="true"
              aria-labelledby="expense-dialog-title"
              className="app-pop fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92svh] w-full max-w-lg flex-col overflow-hidden sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[94vw] sm:-translate-x-1/2 sm:-translate-y-1/2"
            >
              <div className="flex items-center justify-between border-b border-[var(--app-line)] px-5 py-3.5">
                <p id="expense-dialog-title" className="text-[15px] font-semibold text-ink">{editingExpenseId ? 'Edit expense' : 'Add expense'}</p>
                <button type="button" onClick={() => setShowExpenseModal(false)} aria-label="Close" className={buttonClass('ghost', 'sm', 'w-8 px-0!')}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4"><path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" /></svg>
                </button>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                {expenseError && <p className="rounded-lg bg-red-400/10 px-3 py-2 text-[13px] text-red-400">{expenseError}</p>}
                <FormField variant="app" id="description" label="What was it for?" value={expenseForm.description} onChange={(e) => setExpenseForm((p) => ({ ...p, description: e.target.value }))} placeholder="e.g. Cement, 50 bags" />
                <div className="grid grid-cols-2 gap-3">
                  <FormField variant="app" id="amount" label="Amount (₹)" type="number" value={expenseForm.amount} onChange={(e) => setExpenseForm((p) => ({ ...p, amount: e.target.value }))} placeholder="e.g. 21000" />
                  <FormField variant="app" id="expenseDate" label="Date" type="date" value={expenseForm.expenseDate} onChange={(e) => setExpenseForm((p) => ({ ...p, expenseDate: e.target.value }))} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="expense-category" className="mb-1.5 block text-[13px] font-medium text-ink/80">Stage</label>
                    <select id="expense-category" value={expenseForm.category} onChange={(e) => setExpenseForm((p) => ({ ...p, category: e.target.value }))} className={`${fieldClass} h-10`}>
                      {categoryNames.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <FormField variant="app" id="subcategory" label="Sub-type (optional)" value={expenseForm.subcategory} onChange={(e) => setExpenseForm((p) => ({ ...p, subcategory: e.target.value }))} placeholder="e.g. Cement & concrete" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="expense-mode" className="mb-1.5 block text-[13px] font-medium text-ink/80">Paid by</label>
                    <select id="expense-mode" value={expenseForm.paymentMode} onChange={(e) => setExpenseForm((p) => ({ ...p, paymentMode: e.target.value }))} className={`${fieldClass} h-10`}>
                      {PAYMENT_MODES.map((m) => <option key={m} value={m}>{PAYMENT_LABEL[m]}</option>)}
                    </select>
                  </div>
                  <div>
                    <span className="mb-1.5 block text-[13px] font-medium text-ink/80">Status</span>
                    <div role="radiogroup" aria-label="Status" className="grid h-10 grid-cols-2 gap-1 rounded-lg border border-[var(--app-line-strong)] bg-navy-950/40 p-1">
                      {[['paid', 'Paid'], ['pending', 'To pay']].map(([v, l]) => (
                        <button
                          key={v}
                          type="button"
                          role="radio"
                          aria-checked={expenseForm.status === v}
                          onClick={() => setExpenseForm((p) => ({ ...p, status: v }))}
                          className={`rounded-md text-[13px] font-medium transition-colors ${expenseForm.status === v ? 'bg-navy-900 text-ink shadow-[var(--app-shadow)]' : 'text-ink/55 hover:text-ink'}`}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <FormField variant="app" id="vendor" label="Shop or vendor (optional)" value={expenseForm.vendor} onChange={(e) => setExpenseForm((p) => ({ ...p, vendor: e.target.value }))} placeholder="e.g. Sri Venkateswara Traders" />
                  <FormField variant="app" id="invoiceNumber" label="Invoice no. (optional)" value={expenseForm.invoiceNumber} onChange={(e) => setExpenseForm((p) => ({ ...p, invoiceNumber: e.target.value }))} placeholder="e.g. INV-2026-041" />
                </div>
                <FormField variant="app" id="material" label="Material (optional)" value={expenseForm.material} onChange={(e) => setExpenseForm((p) => ({ ...p, material: e.target.value }))} placeholder="e.g. UltraTech OPC 53" />
                <FormField variant="app" id="notes" label="Notes (optional)" value={expenseForm.notes} onChange={(e) => setExpenseForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Anything else worth recording" />
                <div>
                  <label htmlFor="expense-receipt" className="mb-1.5 block text-[13px] font-medium text-ink/80">Receipt or invoice photo (optional)</label>
                  {existingReceiptUrl && !receiptFile && (
                    <p className="mb-1.5 text-[12px] text-ink/50">
                      Current: <a href={resolveFileUrl(existingReceiptUrl)} target="_blank" rel="noreferrer" className="font-medium text-ink/75 underline">view file</a>. Uploading a new one replaces it.
                    </p>
                  )}
                  <input
                    id="expense-receipt"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
                    onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                    className="block w-full rounded-lg border border-dashed border-[var(--app-line-strong)] p-2 text-[13px] text-ink/60 file:mr-3 file:h-8 file:rounded-md file:border file:border-solid file:border-[var(--app-line-strong)] file:bg-navy-900 file:px-3 file:text-[13px] file:font-medium file:text-ink hover:file:bg-navy-800"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-[var(--app-line)] bg-navy-950/40 px-5 py-3">
                <Button variant="ghost" onClick={() => setShowExpenseModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting && <Spinner className="h-4 w-4" />}
                  {editingExpenseId ? 'Save changes' : 'Save expense'}
                </Button>
              </div>
            </motion.form>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            role="status"
            className="app-pop fixed bottom-6 left-1/2 z-50 -translate-x-1/2 px-4 py-2.5 text-[13.5px] text-ink"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardShell>
  )
}

function PlusGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
      <path strokeLinecap="round" d="M12 5v14M5 12h14" />
    </svg>
  )
}

export default BudgetExpensesPage
