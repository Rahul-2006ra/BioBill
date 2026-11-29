import React from 'react'
import { ArrowRight, Zap, Wifi, Phone, Tv, Flame, Droplets, ShoppingCart, Car, Utensils, Heart, Receipt } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatCurrency, formatDate, getBillStatusColor } from '../../utils/formatters'
import clsx from 'clsx'

const mockTransactions = [
  { id: '1', name: 'Mobile Recharge - Airtel', amount: 349, date: '2026-11-24', status: 'paid', category: 'mobile' },
  { id: '2', name: 'Groceries - Big Bazaar', amount: 2340, date: '2026-11-28', status: 'paid', category: 'groceries' },
  { id: '3', name: 'Electricity Bill - TATA', amount: 1850, date: '2026-12-05', status: 'pending', category: 'utilities' },
  { id: '4', name: 'Jio Fiber Internet', amount: 999, date: '2026-12-10', status: 'upcoming', category: 'internet' },
  { id: '5', name: 'Cooking Gas - Indane', amount: 925, date: '2026-11-25', status: 'overdue', category: 'gas' },
]

const categoryIcons = {
  mobile: Phone, internet: Wifi, utilities: Zap, gas: Flame,
  entertainment: Tv, groceries: ShoppingCart, fuel: Car,
  food: Utensils, health: Heart, water: Droplets, other: Receipt,
}

const statusLabels = { paid: 'Paid', pending: 'Pending', upcoming: 'Due Soon', overdue: 'Overdue' }

export default function RecentTransactions({ transactions: propTransactions }) {
  const items = propTransactions ?? mockTransactions

  return (
    <div className="card">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
        <h3 className="text-base font-semibold text-gray-900">Recent Activity</h3>
        <Link to="/bills" className="text-sm text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1">
          View all <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
      {items.length === 0 ? (
        <div className="px-5 py-8 text-center text-sm text-gray-400">
          No recent activity yet.
        </div>
      ) : (
        <div className="divide-y divide-gray-50">
          {items.map(tx => {
            const Icon = categoryIcons[tx.category] || Zap
            const label = tx.name || tx.description || 'Transaction'
            const txDate = tx.date || tx.dueDate || tx.paymentDate
            const status = tx.status || 'paid'
            return (
              <div key={tx.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50/50 transition-colors">
                <div className="w-9 h-9 bg-gray-100 rounded-xl flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-gray-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{label}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{txDate ? formatDate(txDate) : '—'}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold text-gray-900">{formatCurrency(tx.amount)}</p>
                  <span className={clsx('badge text-xs mt-0.5', getBillStatusColor(status))}>
                    {statusLabels[status] || status}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
