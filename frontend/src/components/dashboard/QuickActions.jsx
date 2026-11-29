import React from 'react'
import { Link } from 'react-router-dom'
import { Plus, Mic, Bell, FileText } from 'lucide-react'
import clsx from 'clsx'

const actions = [
  { label: 'Add Bill', icon: Plus, to: '/bills', description: 'Track a new bill', color: 'bg-brand-50 text-brand-700 hover:bg-brand-100' },
  { label: 'Voice Assistant', icon: Mic, to: '/voice', description: 'Speak your query', color: 'bg-violet-50 text-violet-700 hover:bg-violet-100' },
  { label: 'Set Reminder', icon: Bell, to: '/reminders', description: 'Never miss a due date', color: 'bg-amber-50 text-amber-700 hover:bg-amber-100' },
  { label: 'View Report', icon: FileText, to: '/payments', description: 'Payment history', color: 'bg-green-50 text-green-700 hover:bg-green-100' },
]

export default function QuickActions() {
  return (
    <div className="card p-5">
      <h3 className="text-base font-semibold text-gray-900 mb-4">Quick Actions</h3>
      <div className="grid grid-cols-2 gap-3">
        {actions.map(({ label, icon: Icon, to, description, color }) => (
          <Link key={to} to={to}>
            <div className={clsx('rounded-xl p-3.5 transition-colors cursor-pointer', color)}>
              <Icon className="w-5 h-5 mb-2" />
              <p className="text-xs font-semibold leading-tight">{label}</p>
              <p className="text-xs opacity-70 mt-0.5 leading-tight">{description}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
