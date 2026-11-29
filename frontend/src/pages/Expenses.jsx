import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Plus, CreditCard, Pencil, Trash2, Search, Info } from 'lucide-react'
import { expensesApi } from '../services/api'
import { useApp } from '../context/AppContext'
import { formatCurrency, formatDate } from '../utils/formatters'
import ExpenseFormModal from '../components/expenses/ExpenseFormModal'
import ExpenseCategoryChart from '../components/expenses/ExpenseCategoryChart'
import ConfirmModal from '../components/common/ConfirmModal'
import EmptyState from '../components/common/EmptyState'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ErrorBanner from '../components/common/ErrorBanner'
import clsx from 'clsx'

const mockExpenses = [
  { id: '1', description: 'Groceries - Big Bazaar', amount: 2340, date: '2026-11-27', category: 'groceries', paymentMethod: 'UPI' },
  { id: '2', description: 'Petrol - HP Pump', amount: 1500, date: '2026-11-24', category: 'fuel', paymentMethod: 'Cash' },
  { id: '3', description: 'Restaurant - Swiggy', amount: 680, date: '2026-11-20', category: 'food', paymentMethod: 'UPI' },
  { id: '4', description: 'Medical - Apollo Pharmacy', amount: 450, date: '2026-11-16', category: 'health', paymentMethod: 'Card' },
  { id: '5', description: 'Auto & Metro Commute', amount: 320, date: '2026-11-12', category: 'transport', paymentMethod: 'UPI' },
]

const categoryColors = {
  groceries: 'bg-green-100 text-green-700',
  fuel: 'bg-orange-100 text-orange-700',
  food: 'bg-yellow-100 text-yellow-700',
  health: 'bg-red-100 text-red-700',
  transport: 'bg-blue-100 text-blue-700',
  utilities: 'bg-indigo-100 text-indigo-700',
  other: 'bg-gray-100 text-gray-700',
}

const categoryFilterOptions = [
  { value: 'all', label: 'All Categories' },
  { value: 'groceries', label: 'Groceries' },
  { value: 'fuel', label: 'Fuel' },
  { value: 'food', label: 'Food & Dining' },
  { value: 'health', label: 'Health' },
  { value: 'transport', label: 'Transport' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'other', label: 'Other' },
]

function computeSummaryFromList(list) {
  const map = new Map()
  let totalAmount = 0
  for (const exp of list) {
    const amount = Number(exp.amount) || 0
    totalAmount += amount
    const cat = exp.category || 'other'
    const entry = map.get(cat) || { category: cat, amount: 0, count: 0 }
    entry.amount += amount
    entry.count += 1
    map.set(cat, entry)
  }
  return {
    totalAmount,
    count: list.length,
    byCategory: Array.from(map.values()).sort((a, b) => b.amount - a.amount),
  }
}

export default function Expenses() {
  const { addNotification } = useApp()
  const [expenses, setExpenses] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [storageMode, setStorageMode] = useState(null)

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const [formOpen, setFormOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState(null)
  const [deletingExpense, setDeletingExpense] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const syncSummary = useCallback(async (fallbackList) => {
    try {
      const res = await expensesApi.getSummary()
      if (res?.data?.data) {
        setSummary(res.data.data)
        return
      }
    } catch {
      // Fallback to client-computed summary below
    }
    setSummary(computeSummaryFromList(fallbackList))
  }, [])

  const loadExpenses = useCallback(async () => {
    setLoading(true)
    setFetchError('')
    try {
      const [listRes, summaryRes] = await Promise.all([
        expensesApi.getAll(),
        expensesApi.getSummary().catch(() => null),
      ])
      const list = Array.isArray(listRes?.data?.data) ? listRes.data.data : mockExpenses
      setExpenses(list)
      setStorageMode(listRes?.data?.storageMode || null)
      setSummary(summaryRes?.data?.data || computeSummaryFromList(list))
    } catch (err) {
      setExpenses(mockExpenses)
      setSummary(computeSummaryFromList(mockExpenses))
      setStorageMode(null)
      setFetchError(
        err?.message
          ? `Unable to load expenses from server (${err.message}). Showing offline sample data.`
          : 'Unable to connect to the server. Showing offline sample data.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadExpenses()
  }, [loadExpenses])

  const mockSuffix = (res) => {
    const mode = res?.data?.storageMode || storageMode
    if (mode) setStorageMode(mode)
    return mode === 'local-mock' ? ' (Local Persistent Demo Mode)' : ''
  }

  const handleSaveExpense = async (payload) => {
    try {
      let nextList
      if (editingExpense) {
        const res = await expensesApi.update(editingExpense.id, payload)
        const updated = res?.data?.data || { ...editingExpense, ...payload }
        nextList = expenses.map(e => (e.id === editingExpense.id ? updated : e))
        setExpenses(nextList)
        addNotification({ type: 'success', message: `Expense updated${mockSuffix(res)}` })
      } else {
        const res = await expensesApi.create(payload)
        const created = res?.data?.data || { id: Date.now().toString(), ...payload }
        nextList = [created, ...expenses]
        setExpenses(nextList)
        addNotification({ type: 'success', message: `Expense added${mockSuffix(res)}` })
      }
      setSummary(computeSummaryFromList(nextList))
      syncSummary(nextList)
      setFormOpen(false)
      setEditingExpense(null)
    } catch (err) {
      addNotification({ type: 'error', message: err.message || 'Failed to save expense' })
      throw err
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingExpense || deleting) return
    setDeleting(true)
    try {
      const res = await expensesApi.delete(deletingExpense.id)
      const nextList = expenses.filter(e => e.id !== deletingExpense.id)
      setExpenses(nextList)
      setSummary(computeSummaryFromList(nextList))
      syncSummary(nextList)
      addNotification({ type: 'success', message: `Expense deleted${mockSuffix(res)}` })
      setDeletingExpense(null)
    } catch (err) {
      addNotification({ type: 'error', message: err.message || 'Failed to delete expense' })
    } finally {
      setDeleting(false)
    }
  }

  const derivedSummary = useMemo(() => summary || computeSummaryFromList(expenses), [summary, expenses])

  const filtered = expenses
    .filter(e => categoryFilter === 'all' || (e.category || 'other') === categoryFilter)
    .filter(e =>
      !search ||
      (e.description || '').toLowerCase().includes(search.toLowerCase()) ||
      (e.paymentMethod || '').toLowerCase().includes(search.toLowerCase())
    )

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Expenses</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {derivedSummary.count} entries · Total: {formatCurrency(derivedSummary.totalAmount)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => { setEditingExpense(null); setFormOpen(true) }}
          className="btn-primary self-start"
        >
          <Plus className="w-4 h-4" />
          Add Expense
        </button>
      </div>

      {fetchError && <ErrorBanner message={fetchError} onRetry={loadExpenses} />}

      {!fetchError && storageMode === 'local-mock' && (
        <div className="flex items-center gap-2 rounded-xl bg-amber-50/80 border border-amber-200/70 px-4 py-2.5 text-xs text-amber-800">
          <Info className="w-4 h-4 shrink-0" />
          <span>Local Persistent Demo Mode — changes are saved locally in JSON (Firestore not configured).</span>
        </div>
      )}

      <ExpenseCategoryChart data={derivedSummary.byCategory} />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2 flex-1">
          <Search className="w-4 h-4 text-gray-400 shrink-0" />
          <input
            type="text"
            placeholder="Search expenses..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="bg-transparent text-sm outline-none flex-1 placeholder-gray-400"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
          className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-brand-500"
          aria-label="Filter expenses by category"
        >
          {categoryFilterOptions.map(c => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" />
        </div>
      ) : (
        <div className="card divide-y divide-gray-50">
          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={CreditCard} title="No expenses found" description="Add an expense or adjust your search filters." />
            </div>
          ) : (
            filtered.map(exp => (
              <div key={exp.id} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50/50 transition-colors">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{exp.description}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className={clsx('badge text-xs capitalize', categoryColors[exp.category] || categoryColors.other)}>
                      {exp.category}
                    </span>
                    <span className="text-xs text-gray-400">{formatDate(exp.date)}</span>
                    <span className="text-xs text-gray-300">·</span>
                    <span className="text-xs text-gray-400">{exp.paymentMethod}</span>
                  </div>
                </div>
                <p className="text-sm font-bold text-gray-900 shrink-0">{formatCurrency(exp.amount)}</p>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => { setEditingExpense(exp); setFormOpen(true) }}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                    title="Edit expense"
                    aria-label={`Edit ${exp.description}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingExpense(exp)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    title="Delete expense"
                    aria-label={`Delete ${exp.description}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <ExpenseFormModal
        isOpen={formOpen}
        onClose={() => { setFormOpen(false); setEditingExpense(null) }}
        onSubmit={handleSaveExpense}
        initialExpense={editingExpense}
      />

      <ConfirmModal
        isOpen={Boolean(deletingExpense)}
        onClose={() => setDeletingExpense(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Expense"
        message={`Are you sure you want to delete "${deletingExpense?.description}"?`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
      />
    </div>
  )
}
