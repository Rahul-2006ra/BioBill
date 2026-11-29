import React from 'react'
import clsx from 'clsx'

export default function StatCard({ title, value, subtitle, icon: Icon, iconColor = 'text-brand-600', iconBg = 'bg-brand-50', trend, className }) {
  return (
    <div className={clsx('card p-5', className)}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-sm text-gray-500 font-medium truncate">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ml-3', iconBg)}>
            <Icon className={clsx('w-5 h-5', iconColor)} />
          </div>
        )}
      </div>
      {trend && (
        <div className={clsx('mt-3 flex items-center gap-1 text-xs font-medium', trend > 0 ? 'text-red-500' : 'text-green-500')}>
          <span>{trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%</span>
          <span className="text-gray-400">vs last month</span>
        </div>
      )}
    </div>
  )
}
