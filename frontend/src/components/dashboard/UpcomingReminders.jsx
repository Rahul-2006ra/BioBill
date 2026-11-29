import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bell, Check, Clock } from 'lucide-react'
import { formatDate } from '../../utils/formatters'
import clsx from 'clsx'

const priorityBadge = {
  high: 'badge-red',
  medium: 'badge-yellow',
  low: 'badge-blue',
}

export default function UpcomingReminders({ reminders = [], onToggle }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-brand-600" />
          <h3 className="text-base font-semibold text-gray-900">Upcoming Reminders</h3>
        </div>
        <Link to="/reminders" className="text-sm text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1">
          View all <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {reminders.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <p className="text-sm text-gray-500 font-medium">All caught up!</p>
          <p className="text-xs text-gray-400 mt-1">No upcoming incomplete reminders.</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-50">
          {reminders.map(r => (
            <div key={r.id} className="flex items-center gap-3.5 px-5 py-3.5 hover:bg-gray-50/50 transition-colors">
              <button
                type="button"
                onClick={() => onToggle?.(r.id)}
                aria-label={`Mark "${r.title}" completed`}
                className={clsx(
                  'w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors',
                  r.done
                    ? 'bg-brand-600 border-brand-600 text-white'
                    : 'border-gray-300 hover:border-brand-500 text-transparent hover:text-brand-500'
                )}
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{r.title}</p>
                <div className="flex items-center gap-2 text-xs text-gray-400 mt-0.5">
                  {r.billName && <span className="truncate">{r.billName}</span>}
                  {r.billName && r.dueDate && <span>·</span>}
                  {r.dueDate && (
                    <span className="inline-flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" />
                      {formatDate(r.dueDate)}{r.dueTime ? ` at ${r.dueTime}` : ''}
                    </span>
                  )}
                </div>
              </div>
              {r.priority && (
                <span className={clsx('badge text-xs capitalize shrink-0', priorityBadge[r.priority] || 'badge-indigo')}>
                  {r.priority}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
