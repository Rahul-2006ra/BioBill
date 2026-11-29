import React, { useState, useEffect, useCallback } from 'react'
import { Bell, Plus, Clock, CheckCircle2, Trash2, Pencil, Info } from 'lucide-react'
import { remindersApi, billsApi } from '../services/api'
import { useApp } from '../context/AppContext'
import { formatRelativeDate } from '../utils/formatters'
import ReminderFormModal from '../components/reminders/ReminderFormModal'
import ConfirmModal from '../components/common/ConfirmModal'
import EmptyState from '../components/common/EmptyState'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ErrorBanner from '../components/common/ErrorBanner'
import clsx from 'clsx'

const mockReminders = [
  { id: '1', title: 'Pay Cooking Gas Bill', billId: '5', billName: 'Cooking Gas', dueDate: '2026-11-30', dueTime: '09:00', done: false, priority: 'high' },
  { id: '2', title: 'Pay Electricity Bill', billId: '1', billName: 'Electricity Bill', dueDate: '2026-12-04', dueTime: '10:00', done: false, priority: 'high' },
  { id: '3', title: 'Jio Fiber Renewal', billId: '2', billName: 'Internet - Jio Fiber', dueDate: '2026-12-09', dueTime: '18:00', done: false, priority: 'medium' },
  { id: '4', title: 'Mobile Recharge', billId: '3', billName: 'Mobile Recharge', dueDate: '2026-11-24', dueTime: '09:00', done: true, priority: 'medium' },
]

const priorityColors = {
  high: 'border-l-red-500',
  medium: 'border-l-amber-400',
  low: 'border-l-blue-400',
}

const priorityBadges = {
  high: 'badge-red',
  medium: 'badge-yellow',
  low: 'badge-blue',
}

const normalizeReminder = (r) => {
  const isDone = typeof r.done === 'boolean' ? r.done : (r.status === 'done' || r.status === 'dismissed')
  const billLabel = r.billName || r.bill || ''
  const subtitle = billLabel
    ? `${billLabel}${r.amount != null ? ` · ₹${r.amount.toLocaleString('en-IN')}` : ''}`
    : (r.message || (r.amount != null ? `₹${r.amount.toLocaleString('en-IN')}` : ''))
  return {
    ...r,
    billName: billLabel,
    dueTime: r.dueTime || '09:00',
    done: isDone,
    priority: r.priority || (r.status === 'triggered' ? 'high' : 'medium'),
    subtitle,
  }
}

export default function Reminders() {
  const { addNotification } = useApp()
  const [reminders, setReminders] = useState([])
  const [bills, setBills] = useState([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [storageMode, setStorageMode] = useState(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editingReminder, setEditingReminder] = useState(null)
  const [deletingReminder, setDeletingReminder] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    setFetchError('')
    try {
      const [remRes, billsRes] = await Promise.all([
        remindersApi.getAll(),
        billsApi.getAll().catch(() => null),
      ])
      const list = Array.isArray(remRes?.data?.data) ? remRes.data.data : mockReminders
      setReminders(list.map(normalizeReminder))
      setStorageMode(remRes?.data?.storageMode || null)

      const billsList = Array.isArray(billsRes?.data?.data) ? billsRes.data.data : []
      setBills(billsList)
    } catch (err) {
      setReminders(mockReminders.map(normalizeReminder))
      setStorageMode(null)
      setFetchError(
        err?.message
          ? `Unable to load reminders from server (${err.message}). Showing offline sample data.`
          : 'Unable to connect to the server. Showing offline sample data.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const mockSuffix = (res) => {
    const mode = res?.data?.storageMode || storageMode
    if (mode) setStorageMode(mode)
    return mode === 'local-mock' ? ' (Local Persistent Demo Mode)' : ''
  }

  const handleSaveReminder = async (payload) => {
    try {
      if (editingReminder) {
        const res = await remindersApi.update(editingReminder.id, payload)
        const updated = normalizeReminder(res?.data?.data || { ...editingReminder, ...payload })
        setReminders(prev => prev.map(r => (r.id === editingReminder.id ? updated : r)))
        addNotification({ type: 'success', message: `Reminder updated${mockSuffix(res)}` })
      } else {
        const res = await remindersApi.create(payload)
        const created = normalizeReminder(res?.data?.data || { id: Date.now().toString(), ...payload, done: false })
        setReminders(prev => [created, ...prev])
        addNotification({ type: 'success', message: `Reminder created${mockSuffix(res)}` })
      }
      setFormOpen(false)
      setEditingReminder(null)
    } catch (err) {
      addNotification({ type: 'error', message: err.message || 'Failed to save reminder' })
      throw err
    }
  }

  const toggleDone = async (id) => {
    const current = reminders.find(r => r.id === id)
    if (!current) return
    const optimisticDone = !current.done

    setReminders(prev => prev.map(r => (r.id === id ? { ...r, done: optimisticDone } : r)))

    try {
      const res = await remindersApi.toggle(id)
      const updated = res?.data?.data
      if (updated) {
        setReminders(prev => prev.map(r => (r.id === id ? normalizeReminder(updated) : r)))
      }
      addNotification({
        type: 'success',
        message: `${optimisticDone ? 'Reminder completed' : 'Reminder reopened'}${mockSuffix(res)}`,
      })
    } catch (err) {
      setReminders(prev => prev.map(r => (r.id === id ? current : r)))
      addNotification({ type: 'error', message: err.message || 'Failed to update reminder' })
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingReminder || deleting) return
    setDeleting(true)
    try {
      const res = await remindersApi.delete(deletingReminder.id)
      setReminders(prev => prev.filter(r => r.id !== deletingReminder.id))
      addNotification({ type: 'success', message: `Reminder deleted${mockSuffix(res)}` })
      setDeletingReminder(null)
    } catch (err) {
      addNotification({ type: 'error', message: err.message || 'Failed to delete reminder' })
    } finally {
      setDeleting(false)
    }
  }

  const active = reminders.filter(r => !r.done)
  const done = reminders.filter(r => r.done)

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Reminders</h2>
          <p className="text-sm text-gray-500 mt-0.5">{active.length} active reminders</p>
        </div>
        <button
          type="button"
          onClick={() => { setEditingReminder(null); setFormOpen(true) }}
          className="btn-primary self-start"
        >
          <Plus className="w-4 h-4" />
          New Reminder
        </button>
      </div>

      {fetchError && <ErrorBanner message={fetchError} onRetry={loadData} />}

      {!fetchError && storageMode === 'local-mock' && (
        <div className="flex items-center gap-2 rounded-xl bg-amber-50/80 border border-amber-200/70 px-4 py-2.5 text-xs text-amber-800">
          <Info className="w-4 h-4 shrink-0" />
          <span>Local Persistent Demo Mode — changes are saved locally in JSON (Firestore not configured).</span>
        </div>
      )}

      {loading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" />
        </div>
      ) : active.length === 0 && done.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No reminders set"
          description="Set reminders for your upcoming bills so you never miss a payment."
        />
      ) : (
        <>
          {active.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Active</h3>
              {active.map(r => (
                <div
                  key={r.id}
                  className={clsx(
                    'card p-4 border-l-4 flex items-start gap-4',
                    priorityColors[r.priority] || priorityColors.medium
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleDone(r.id)}
                    className="mt-0.5 w-5 h-5 rounded-full border-2 border-gray-300 hover:border-brand-500 transition-colors shrink-0 flex items-center justify-center"
                    aria-label={`Mark "${r.title}" complete`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-gray-900">{r.title}</p>
                      <span className={clsx('badge text-[11px] capitalize', priorityBadges[r.priority] || priorityBadges.medium)}>
                        {r.priority}
                      </span>
                    </div>
                    {r.subtitle && <p className="text-xs text-gray-400 mt-0.5">{r.subtitle}</p>}
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Clock className="w-3 h-3" />
                      <span>{formatRelativeDate(r.dueDate)} · {r.dueTime}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => { setEditingReminder(r); setFormOpen(true) }}
                        className="p-1 text-gray-400 hover:text-brand-600 transition-colors"
                        aria-label={`Edit ${r.title}`}
                        title="Edit reminder"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingReminder(r)}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                        aria-label={`Delete ${r.title}`}
                        title="Delete reminder"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {done.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">Completed</h3>
              {done.map(r => (
                <div key={r.id} className="card p-4 flex items-start gap-4 opacity-65">
                  <button
                    type="button"
                    onClick={() => toggleDone(r.id)}
                    className="mt-0.5 w-5 h-5 rounded-full bg-green-500 border-2 border-green-500 flex items-center justify-center shrink-0"
                    aria-label={`Reopen "${r.title}"`}
                  >
                    <CheckCircle2 className="w-3 h-3 text-white" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-500 line-through">{r.title}</p>
                    {r.subtitle && <p className="text-xs text-gray-400 mt-0.5">{r.subtitle}</p>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => { setEditingReminder(r); setFormOpen(true) }}
                      className="p-1 text-gray-400 hover:text-brand-600 transition-colors"
                      aria-label={`Edit ${r.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingReminder(r)}
                      className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                      aria-label={`Delete ${r.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <ReminderFormModal
        isOpen={formOpen}
        onClose={() => { setFormOpen(false); setEditingReminder(null) }}
        onSubmit={handleSaveReminder}
        initialReminder={editingReminder}
        bills={bills}
      />

      <ConfirmModal
        isOpen={Boolean(deletingReminder)}
        onClose={() => setDeletingReminder(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Reminder"
        message={`Are you sure you want to delete "${deletingReminder?.title}"?`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
      />
    </div>
  )
}
