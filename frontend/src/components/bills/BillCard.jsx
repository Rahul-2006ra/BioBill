import React from 'react'
import { Zap, Wifi, Phone, Tv, Flame, Droplets, Receipt, CheckCircle2, Pencil, Trash2 } from 'lucide-react'
import { formatCurrency, formatRelativeDate, getBillStatusColor } from '../../utils/formatters'
import clsx from 'clsx'

const categoryIcons = {
  utilities: Zap,
  internet: Wifi,
  mobile: Phone,
  entertainment: Tv,
  gas: Flame,
  water: Droplets,
  other: Receipt,
}

const statusLabels = {
  paid: 'Paid',
  pending: 'Pending',
  upcoming: 'Due Soon',
  overdue: 'Overdue',
}

export default function BillCard({ bill, onMarkPaid, onEdit, onDelete }) {
  const Icon = categoryIcons[bill.category] || Receipt
  const isOverdue = bill.status === 'overdue'

  return (
    <div className={clsx('card-hover p-4 flex items-center gap-4', isOverdue && 'border-red-100')}>
      <div
        className={clsx(
          'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
          isOverdue ? 'bg-red-50' : 'bg-gray-100'
        )}
      >
        <Icon className={clsx('w-5 h-5', isOverdue ? 'text-red-500' : 'text-gray-500')} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-gray-900 truncate">{bill.name}</p>
          {bill.recurring && (
            <span className="text-[10px] badge badge-indigo">Recurring</span>
          )}
        </div>
        <p className="text-xs text-gray-400 mt-0.5 truncate">
          {bill.provider || 'General'} · Due {formatRelativeDate(bill.dueDate)}
        </p>
      </div>

      <div className="text-right shrink-0">
        <p className="text-sm font-bold text-gray-900">{formatCurrency(bill.amount)}</p>
        <span className={clsx('badge text-xs mt-1', getBillStatusColor(bill.status))}>
          {statusLabels[bill.status] || bill.status}
        </span>
      </div>

      <div className="flex items-center gap-1 shrink-0 ml-1">
        {bill.status !== 'paid' && onMarkPaid && (
          <button
            type="button"
            onClick={() => onMarkPaid(bill)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 transition-colors"
            title="Mark as paid"
            aria-label={`Mark ${bill.name} as paid`}
          >
            <CheckCircle2 className="w-4 h-4" />
          </button>
        )}
        {onEdit && (
          <button
            type="button"
            onClick={() => onEdit(bill)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
            title="Edit bill"
            aria-label={`Edit ${bill.name}`}
          >
            <Pencil className="w-4 h-4" />
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(bill)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
            title="Delete bill"
            aria-label={`Delete ${bill.name}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )
}
