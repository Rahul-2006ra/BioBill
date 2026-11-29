import React from 'react'
import { useApp } from '../../context/AppContext'
import { CheckCircle2, AlertCircle, Info } from 'lucide-react'
import clsx from 'clsx'

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

const styles = {
  success: 'bg-green-50 border-green-200 text-green-800',
  error: 'bg-red-50 border-red-200 text-red-800',
  info: 'bg-brand-50 border-brand-200 text-brand-800',
}

export default function NotificationToast() {
  const { notifications } = useApp()

  if (!notifications.length) return null

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {notifications.map(({ id, type = 'info', message }) => {
        const Icon = icons[type] || Info
        return (
          <div
            key={id}
            className={clsx('flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg pointer-events-auto animate-fade-in', styles[type])}
          >
            <Icon className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="text-sm font-medium flex-1">{message}</p>
          </div>
        )
      })}
    </div>
  )
}
