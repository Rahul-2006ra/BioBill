import React from 'react'
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react'
import Modal from './Modal'
import clsx from 'clsx'

/**
 * Reusable confirmation modal for destructive actions or payment confirmations.
 */
export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  details,
}) {
  const isDanger = variant === 'danger'
  const Icon = isDanger ? AlertTriangle : CheckCircle2

  const handleClose = () => {
    if (!loading) {
      onClose?.()
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} size="sm">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={clsx(
              'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
              isDanger ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-600',
            )}
          >
            <Icon className="w-5 h-5" />
          </div>
          <p className="text-sm text-gray-600 leading-relaxed pt-0.5">{message}</p>
        </div>

        {details && (
          <div className="rounded-xl bg-gray-50 border border-gray-100 p-3.5 text-sm text-gray-700">
            {details}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="btn-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={clsx(
              isDanger
                ? 'inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed'
                : 'btn-primary',
            )}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}
