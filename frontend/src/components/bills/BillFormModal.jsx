import React, { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import Modal from '../common/Modal'

const CATEGORIES = [
  { value: 'utilities', label: 'Utilities' },
  { value: 'internet', label: 'Internet' },
  { value: 'mobile', label: 'Mobile' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'gas', label: 'Gas' },
  { value: 'water', label: 'Water' },
  { value: 'other', label: 'Other' },
]

const STATUSES = [
  { value: 'upcoming', label: 'Due Soon (Upcoming)' },
  { value: 'pending', label: 'Pending' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'paid', label: 'Paid' },
]

function getLocalToday() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const EMPTY_FORM = {
  name: '',
  provider: '',
  category: 'utilities',
  amount: '',
  dueDate: getLocalToday(),
  status: 'upcoming',
  recurring: false,
}

export default function BillFormModal({ isOpen, onClose, onSubmit, initialBill = null }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const isEdit = Boolean(initialBill)

  useEffect(() => {
    if (!isOpen) return
    const today = getLocalToday()
    if (initialBill) {
      setForm({
        name: initialBill.name || '',
        provider: initialBill.provider || '',
        category: initialBill.category || 'utilities',
        amount: initialBill.amount != null ? String(initialBill.amount) : '',
        dueDate: initialBill.dueDate ? String(initialBill.dueDate).slice(0, 10) : today,
        status: initialBill.status || 'upcoming',
        recurring: Boolean(initialBill.recurring),
      })
    } else {
      setForm({
        ...EMPTY_FORM,
        dueDate: today,
      })
    }
    setErrors({})
    setSubmitting(false)
  }, [isOpen, initialBill])

  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = 'Bill name is required'
    const num = Number(form.amount)
    if (!form.amount || !Number.isFinite(num) || num <= 0) {
      next.amount = 'Enter a valid amount greater than 0'
    } else if (num > 10000000) {
      next.amount = 'Amount cannot exceed ₹1,00,00,000'
    }
    if (!form.dueDate) next.dueDate = 'Due date is required'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || !validate()) return

    setSubmitting(true)
    try {
      await onSubmit({
        name: form.name.trim(),
        provider: form.provider.trim(),
        category: form.category,
        amount: Number(form.amount),
        dueDate: form.dueDate,
        status: form.status,
        recurring: Boolean(form.recurring),
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => { if (!submitting) onClose?.() }}
      title={isEdit ? 'Edit Bill' : 'Add New Bill'}
      subtitle={isEdit ? 'Update bill details and due schedule' : 'Track a recurring or one-time bill'}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Bill Name *</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. Electricity Bill"
            className="input-field"
          />
          {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Biller / Provider</label>
            <input
              type="text"
              value={form.provider}
              onChange={(e) => setForm(prev => ({ ...prev, provider: e.target.value }))}
              placeholder="e.g. TATA Power"
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value }))}
              className="input-field"
            >
              {CATEGORIES.map(c => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Amount (₹) *</label>
            <input
              type="number"
              min="0.01"
              max="10000000"
              step="any"
              value={form.amount}
              onChange={(e) => setForm(prev => ({ ...prev, amount: e.target.value }))}
              placeholder="0.00"
              className="input-field"
            />
            {errors.amount && <p className="text-xs text-red-600 mt-1">{errors.amount}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Due Date *</label>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm(prev => ({ ...prev, dueDate: e.target.value }))}
              className="input-field"
            />
            {errors.dueDate && <p className="text-xs text-red-600 mt-1">{errors.dueDate}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value }))}
              className="input-field"
            >
              {STATUSES.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2.5 pt-4 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.recurring}
              onChange={(e) => setForm(prev => ({ ...prev, recurring: e.target.checked }))}
              className="w-4 h-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
            />
            <span className="text-sm text-gray-700">Recurring monthly bill</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? 'Save Changes' : 'Add Bill'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
