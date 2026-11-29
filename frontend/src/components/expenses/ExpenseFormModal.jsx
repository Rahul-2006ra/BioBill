import React, { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import Modal from '../common/Modal'

const CATEGORIES = [
  { value: 'groceries', label: 'Groceries' },
  { value: 'fuel', label: 'Fuel' },
  { value: 'food', label: 'Food & Dining' },
  { value: 'health', label: 'Health & Medical' },
  { value: 'transport', label: 'Transport' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'other', label: 'Other' },
]

const PAYMENT_METHODS = ['UPI', 'Card', 'Cash', 'NetBanking']

function getLocalToday() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const EMPTY_FORM = {
  description: '',
  category: 'groceries',
  amount: '',
  date: getLocalToday(),
  paymentMethod: 'UPI',
}

export default function ExpenseFormModal({ isOpen, onClose, onSubmit, initialExpense = null }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const isEdit = Boolean(initialExpense)

  useEffect(() => {
    if (!isOpen) return
    const today = getLocalToday()
    if (initialExpense) {
      setForm({
        description: initialExpense.description || '',
        category: initialExpense.category || 'other',
        amount: initialExpense.amount != null ? String(initialExpense.amount) : '',
        date: initialExpense.date ? String(initialExpense.date).slice(0, 10) : today,
        paymentMethod: initialExpense.paymentMethod || 'UPI',
      })
    } else {
      setForm({
        ...EMPTY_FORM,
        date: today,
      })
    }
    setErrors({})
    setSubmitting(false)
  }, [isOpen, initialExpense])

  const validate = () => {
    const next = {}
    if (!form.description.trim()) next.description = 'Description is required'
    const num = Number(form.amount)
    if (!form.amount || !Number.isFinite(num) || num <= 0) {
      next.amount = 'Enter a valid amount greater than 0'
    } else if (num > 10000000) {
      next.amount = 'Amount cannot exceed ₹1,00,00,000'
    }
    if (!form.date) next.date = 'Date is required'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || !validate()) return

    setSubmitting(true)
    try {
      await onSubmit({
        description: form.description.trim(),
        category: form.category,
        amount: Number(form.amount),
        date: form.date,
        paymentMethod: form.paymentMethod,
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => { if (!submitting) onClose?.() }}
      title={isEdit ? 'Edit Expense' : 'Add Expense'}
      subtitle={isEdit ? 'Update your expense entry' : 'Log a new daily expense'}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Description *</label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
            placeholder="e.g. Groceries - Big Bazaar"
            className="input-field"
          />
          {errors.description && <p className="text-xs text-red-600 mt-1">{errors.description}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Date *</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm(prev => ({ ...prev, date: e.target.value }))}
              className="input-field"
            />
            {errors.date && <p className="text-xs text-red-600 mt-1">{errors.date}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Payment Method</label>
            <select
              value={form.paymentMethod}
              onChange={(e) => setForm(prev => ({ ...prev, paymentMethod: e.target.value }))}
              className="input-field"
            >
              {PAYMENT_METHODS.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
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
            {isEdit ? 'Save Changes' : 'Add Expense'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
