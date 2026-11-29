import React from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import clsx from 'clsx'

/**
 * Reusable error banner with an optional retry action.
 */
export default function ErrorBanner({
  message = 'Unable to connect to the server.',
  onRetry,
  className,
}) {
  return (
    <div
      role="alert"
      className={clsx(
        'flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-red-800',
        className,
      )}
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
          <AlertCircle className="w-4 h-4" />
        </div>
        <p className="text-sm font-medium leading-snug">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 shadow-sm transition-colors hover:bg-red-100/60 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  )
}
