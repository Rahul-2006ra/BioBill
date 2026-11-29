import React, { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import Modal from '../common/Modal'

const PRIORITIES = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

function getLocalToday() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default function ReminderFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialReminder = null,
  bills = [],
}) {
  const [title, setTitle] = useState('')
  const [selectedBillValue, setSelectedBillValue] = useState('')
  const [customBillName, setCustomBillName] = useState('')
  const [dueDate, setDueDate] = useState(getLocalToday())
  const [dueTime, setDueTime] = useState('09:00')
  const [priority, setPriority] = useState('medium')
  const [done, setDone] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const isEdit = Boolean(initialReminder)

  useEffect(() => {
    if (!isOpen) return
    const today = getLocalToday()
    if (initialReminder) {
      setTitle(initialReminder.title || '')
      setDueDate(initialReminder.dueDate ? String(initialReminder.dueDate).slice(0, 10) : today)
      setDueTime(initialReminder.dueTime || '09:00')
      setPriority(initialReminder.priority || 'medium')
      setDone(Boolean(initialReminder.done))

      const matchedBill = bills.find(
        b => (initialReminder.billId && b.id === initialReminder.billId) ||
             (initialReminder.billName && b.name === initialReminder.billName)
      )
      if (matchedBill) {
        setSelectedBillValue(matchedBill.id)
        setCustomBillName('')
      } else if (initialReminder.billName || initialReminder.bill) {
        setSelectedBillValue('__custom__')
        setCustomBillName(initialReminder.billName || initialReminder.bill || '')
      } else {
        setSelectedBillValue('')
        setCustomBillName('')
      }
    } else {
      setTitle('')
      setSelectedBillValue(bills[0]?.id || '__custom__')
      setCustomBillName('')
      setDueDate(today)
      setDueTime('09:00')
      setPriority('medium')
      setDone(false)
    }
    setErrors({})
    setSubmitting(false)
  }, [isOpen, initialReminder, bills])

  const validate = () => {
    const next = {}
    if (!title.trim()) next.title = 'Reminder title is required'
    if (!dueDate) next.dueDate = 'Due date is required'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || !validate()) return

    let billId = null
    let billName = ''
    if (selectedBillValue === '__custom__') {
      billName = customBillName.trim()
    } else if (selectedBillValue) {
      const matched = bills.find(b => b.id === selectedBillValue)
      billId = matched?.id || null
      billName = matched?.name || ''
    }

    setSubmitting(true)
    try {
      await onSubmit({
        title: title.trim(),
        billId,
        billName,
        dueDate,
        dueTime: dueTime || '09:00',
        priority,
        ...(isEdit ? { done } : {}),
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => { if (!submitting) onClose?.() }}
      title={isEdit ? 'Edit Reminder' : 'New Reminder'}
      subtitle={isEdit ? 'Update reminder schedule and priority' : 'Schedule a reminder for an upcoming bill'}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Reminder Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Pay Electricity Bill"
            className="input-field"
          />
          {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Linked Bill</label>
          <select
            value={selectedBillValue}
            onChange={(e) => setSelectedBillValue(e.target.value)}
            className="input-field"
          >
            <option value="">None</option>
            {bills.map(b => (
              <option key={b.id} value={b.id}>
                {b.name}{b.provider ? ` (${b.provider})` : ''}
              </option>
            ))}
            <option value="__custom__">Custom bill name...</option>
          </select>
        </div>

        {selectedBillValue === '__custom__' && (
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Custom Bill Name</label>
            <input
              type="text"
              value={customBillName}
              onChange={(e) => setCustomBillName(e.target.value)}
              placeholder="e.g. Society Maintenance"
              className="input-field"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Due Date *</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="input-field"
            />
            {errors.dueDate && <p className="text-xs text-red-600 mt-1">{errors.dueDate}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Time</label>
            <input
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="input-field"
            >
              {PRIORITIES.map(p => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>
        </div>

        {isEdit && (
          <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={done}
              onChange={(e) => setDone(e.target.checked)}
              className="w-4 h-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
            />
            <span className="text-sm text-gray-700">Mark as completed</span>
          </label>
        )}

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
            {isEdit ? 'Save Changes' : 'Create Reminder'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
