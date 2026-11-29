import React from 'react'
import { Clock, AlertTriangle, CheckCircle2, Wallet, ArrowRight } from 'lucide-react'
import { formatCurrency, formatDate, getBillStatusColor } from '../../utils/formatters'
import clsx from 'clsx'

const statusLabels = {
  paid: 'Paid',
  pending: 'Pending',
  upcoming: 'Due Soon',
  overdue: 'Overdue',
}

export default function PaymentOverview({ bills = [], payments = [], onPayBill }) {
  const unpaidBills = bills
    .filter(b => b.status !== 'paid')
    .sort((a, b) => String(a.dueDate || '').localeCompare(String(b.dueDate || '')))

  const pendingBills = unpaidBills.filter(b => b.status === 'pending' || b.status === 'upcoming')
  const overdueBills = unpaidBills.filter(b => b.status === 'overdue')

  const totalDue = unpaidBills.reduce((s, b) => s + Number(b.amount || 0), 0)
  const pendingAmount = pendingBills.reduce((s, b) => s + Number(b.amount || 0), 0)
  const overdueAmount = overdueBills.reduce((s, b) => s + Number(b.amount || 0), 0)
  const completedAmount = payments.reduce((s, p) => s + Number(p.amount || 0), 0)

  const summaryCards = [
    {
      label: 'Total Amount Due',
      value: formatCurrency(totalDue),
      sub: `${unpaidBills.length} unpaid ${unpaidBills.length === 1 ? 'bill' : 'bills'}`,
      icon: Wallet,
      iconBg: 'bg-brand-50',
      iconColor: 'text-brand-600',
    },
    {
      label: 'Pending Payments',
      value: formatCurrency(pendingAmount),
      sub: `${pendingBills.length} upcoming / pending`,
      icon: Clock,
      iconBg: 'bg-amber-50',
      iconColor: 'text-amber-600',
    },
    {
      label: 'Overdue Payments',
      value: formatCurrency(overdueAmount),
      sub: `${overdueBills.length} overdue`,
      icon: AlertTriangle,
      iconBg: 'bg-red-50',
      iconColor: 'text-red-600',
    },
    {
      label: 'Recently Completed',
      value: formatCurrency(completedAmount),
      sub: `${payments.length} completed`,
      icon: CheckCircle2,
      iconBg: 'bg-green-50',
      iconColor: 'text-green-600',
    },
  ]

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map(card => {
          const Icon = card.icon
          return (
            <div key={card.label} className="card p-4 flex items-start gap-3">
              <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', card.iconBg)}>
                <Icon className={clsx('w-5 h-5', card.iconColor)} />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-500 font-medium">{card.label}</p>
                <p className="text-lg font-bold text-gray-900 mt-0.5 truncate">{card.value}</p>
                <p className="text-[11px] text-gray-400 mt-0.5">{card.sub}</p>
              </div>
            </div>
          )
        })}
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Upcoming Payment Deadlines</h3>
            <p className="text-xs text-gray-400">Sorted by due date — pay any unpaid bill using simulated UPI</p>
          </div>
          <span className="badge badge-indigo text-xs">{unpaidBills.length} due</span>
        </div>

        {unpaidBills.length === 0 ? (
          <div className="px-5 py-6 text-center text-sm text-gray-500">
            All bills are paid! No upcoming deadlines right now.
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {unpaidBills.map(bill => (
              <div key={bill.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-gray-50/50 transition-colors">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-gray-900 truncate">{bill.name}</p>
                    <span className={clsx('badge text-[11px]', getBillStatusColor(bill.status))}>
                      {statusLabels[bill.status] || bill.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {bill.provider || 'General'} · Due {formatDate(bill.dueDate)}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <p className="text-sm font-bold text-gray-900">{formatCurrency(bill.amount)}</p>
                  {onPayBill && (
                    <button
                      type="button"
                      onClick={() => onPayBill(bill)}
                      className="btn-primary text-xs px-3 py-1.5"
                    >
                      Pay Now (Simulated)
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
