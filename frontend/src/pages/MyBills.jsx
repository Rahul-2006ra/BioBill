import React, { useState, useEffect, useCallback } from 'react'
import { Plus, Search, Receipt, Info } from 'lucide-react'
import { billsApi } from '../services/api'
import { useApp } from '../context/AppContext'
import { formatCurrency } from '../utils/formatters'
import BillCard from '../components/bills/BillCard'
import BillFormModal from '../components/bills/BillFormModal'
import UpiPaymentModal from '../components/payments/UpiPaymentModal'
import ConfirmModal from '../components/common/ConfirmModal'
import EmptyState from '../components/common/EmptyState'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ErrorBanner from '../components/common/ErrorBanner'
import clsx from 'clsx'

const mockBills = [
  { id: '1', name: 'Electricity Bill', amount: 1850, dueDate: '2026-12-05', status: 'pending', category: 'utilities', provider: 'TATA Power', recurring: true },
  { id: '2', name: 'Internet - Jio Fiber', amount: 999, dueDate: '2026-12-10', status: 'upcoming', category: 'internet', provider: 'Jio', recurring: true },
  { id: '3', name: 'Mobile Recharge', amount: 349, dueDate: '2026-11-25', status: 'paid', paidAt: '2026-11-24T10:30:00.000Z', category: 'mobile', provider: 'Airtel', recurring: true },
  { id: '4', name: 'DTH Subscription', amount: 450, dueDate: '2026-12-18', status: 'upcoming', category: 'entertainment', provider: 'Tata Play', recurring: true },
  { id: '5', name: 'Cooking Gas', amount: 925, dueDate: '2026-11-22', status: 'overdue', category: 'gas', provider: 'Indane', recurring: false },
  { id: '6', name: 'Water Bill', amount: 320, dueDate: '2026-12-12', status: 'upcoming', category: 'water', provider: 'BMC', recurring: true },
]

const statusFilters = ['all', 'pending', 'upcoming', 'paid', 'overdue']
const categoryFilters = [
  { value: 'all', label: 'All Categories' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'internet', label: 'Internet' },
  { value: 'mobile', label: 'Mobile' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'gas', label: 'Gas' },
  { value: 'water', label: 'Water' },
  { value: 'other', label: 'Other' },
]

export default function MyBills() {
  const { addNotification } = useApp()
  const [bills, setBills] = useState([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [storageMode, setStorageMode] = useState(null)

  const [filter, setFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [search, setSearch] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingBill, setEditingBill] = useState(null)
  const [deletingBill, setDeletingBill] = useState(null)
  const [payingBill, setPayingBill] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const loadBills = useCallback(async () => {
    setLoading(true)
    setFetchError('')
    try {
      const res = await billsApi.getAll()
      const list = Array.isArray(res?.data?.data) ? res.data.data : mockBills
      setBills(list)
      setStorageMode(res?.data?.storageMode || null)
    } catch (err) {
      setBills(mockBills)
      setStorageMode(null)
      setFetchError(
        err?.message
          ? `Unable to load bills from server (${err.message}). Showing offline sample data.`
          : 'Unable to connect to the server. Showing offline sample data.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadBills()
  }, [loadBills])

  const mockSuffix = (res) => {
    const mode = res?.data?.storageMode || res?.data?.data?.storageMode || storageMode
    if (mode) setStorageMode(mode)
    return mode === 'local-mock' ? ' (Local Persistent Demo Mode)' : ''
  }

  const handleSaveBill = async (payload) => {
    try {
      if (editingBill) {
        const res = await billsApi.update(editingBill.id, payload)
        const updated = res?.data?.data || { ...editingBill, ...payload }
        setBills(prev => prev.map(b => (b.id === editingBill.id ? updated : b)))
        addNotification({ type: 'success', message: `Bill updated${mockSuffix(res)}` })
      } else {
        const res = await billsApi.create(payload)
        const created = res?.data?.data || { id: Date.now().toString(), ...payload }
        setBills(prev => [created, ...prev])
        addNotification({ type: 'success', message: `Bill added${mockSuffix(res)}` })
      }
      setFormOpen(false)
      setEditingBill(null)
    } catch (err) {
      addNotification({ type: 'error', message: err.message || 'Failed to save bill' })
      throw err
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingBill || actionLoading) return
    setActionLoading(true)
    try {
      const res = await billsApi.delete(deletingBill.id)
      setBills(prev => prev.filter(b => b.id !== deletingBill.id))
      addNotification({ type: 'success', message: `Bill deleted${mockSuffix(res)}` })
      setDeletingBill(null)
    } catch (err) {
      addNotification({ type: 'error', message: err.message || 'Failed to delete bill' })
    } finally {
      setActionLoading(false)
    }
  }

  const handlePaymentSuccess = async ({ bill: updatedBill, storageMode: mode }) => {
    if (updatedBill) {
      setBills(prev => prev.map(b => (b.id === updatedBill.id ? updatedBill : b)))
    }
    const resolvedMode = mode || storageMode
    if (resolvedMode) setStorageMode(resolvedMode)
    addNotification({
      type: 'success',
      message: `Simulated payment recorded for ${updatedBill?.name || payingBill?.name || 'bill'}${resolvedMode === 'local-mock' ? ' (Local Persistent Demo Mode)' : ''}`,
    })
    try {
      const res = await billsApi.getAll()
      if (Array.isArray(res?.data?.data)) {
        setBills(res.data.data)
      }
    } catch {
      // Keep optimistic state if refresh fails
    }
  }

  const filtered = bills
    .filter(b => filter === 'all' || b.status === filter)
    .filter(b => categoryFilter === 'all' || (b.category || 'other') === categoryFilter)
    .filter(b =>
      !search ||
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      (b.provider || '').toLowerCase().includes(search.toLowerCase())
    )

  const pendingCount = bills.filter(b => b.status !== 'paid').length
  const totalPending = bills.filter(b => b.status !== 'paid').reduce((s, b) => s + Number(b.amount || 0), 0)

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">My Bills</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {pendingCount} pending · {formatCurrency(totalPending)} due
          </p>
        </div>
        <button
          type="button"
          onClick={() => { setEditingBill(null); setFormOpen(true) }}
          className="btn-primary self-start"
        >
          <Plus className="w-4 h-4" />
          Add Bill
        </button>
      </div>

      {fetchError && <ErrorBanner message={fetchError} onRetry={loadBills} />}

      {!fetchError && storageMode === 'local-mock' && (
        <div className="flex items-center gap-2 rounded-xl bg-amber-50/80 border border-amber-200/70 px-4 py-2.5 text-xs text-amber-800">
          <Info className="w-4 h-4 shrink-0" />
          <span>Local Persistent Demo Mode — changes are saved locally in JSON (Firestore not configured).</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2 flex-1">
          <Search className="w-4 h-4 text-gray-400 shrink-0" />
          <input
            type="text"
            placeholder="Search bills or billers..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="bg-transparent text-sm outline-none flex-1 placeholder-gray-400"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
          className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-brand-500"
          aria-label="Filter by category"
        >
          {categoryFilters.map(c => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>

        <div className="flex gap-1 bg-gray-100 rounded-lg p-1 overflow-x-auto">
          {statusFilters.map(f => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={clsx(
                'px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors',
                filter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              )}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No bills found"
              description="Try adjusting your filters or add a new bill."
            />
          ) : (
            filtered.map(bill => (
              <BillCard
                key={bill.id}
                bill={bill}
                onMarkPaid={(b) => setPayingBill(b)}
                onEdit={(b) => { setEditingBill(b); setFormOpen(true) }}
                onDelete={(b) => setDeletingBill(b)}
              />
            ))
          )}
        </div>
      )}

      <BillFormModal
        isOpen={formOpen}
        onClose={() => { setFormOpen(false); setEditingBill(null) }}
        onSubmit={handleSaveBill}
        initialBill={editingBill}
      />

      <ConfirmModal
        isOpen={Boolean(deletingBill)}
        onClose={() => setDeletingBill(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Bill"
        message={`Are you sure you want to delete "${deletingBill?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        loading={actionLoading}
      />

      <UpiPaymentModal
        isOpen={Boolean(payingBill)}
        onClose={() => setPayingBill(null)}
        bill={payingBill}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </div>
  )
}
