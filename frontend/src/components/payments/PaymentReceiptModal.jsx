import React from 'react'
import { Download, Printer, CheckCircle2, Receipt, ShieldAlert } from 'lucide-react'
import Modal from '../common/Modal'
import { formatCurrency, formatDate } from '../../utils/formatters'

function formatDateTime(payment) {
  if (!payment) return '—'
  if (payment.paidAt) {
    return formatDate(payment.paidAt, 'dd MMM yyyy, hh:mm a')
  }
  return formatDate(payment.paymentDate || payment.date, 'dd MMM yyyy')
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function buildReceiptHtml(payment) {
  const ref = payment.transactionRef || payment.transactionId || '—'
  const dateTime = formatDateTime(payment)
  const statusText = payment.simulated ? 'Paid (Simulated)' : 'Paid'
  const badgeText = payment.simulated ? 'SIMULATED TRANSACTION' : 'PAYMENT RECEIPT'

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>BolBill Receipt - ${escapeHtml(ref)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; color: #111827; padding: 32px; margin: 0; }
    .card { max-width: 480px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px; padding: 28px; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f3f4f6; padding-bottom: 16px; margin-bottom: 20px; }
    .brand { font-size: 20px; font-weight: 700; color: #4f46e5; }
    .badge { font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 9999px; background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
    .amount-box { text-align: center; background: #f9fafb; border-radius: 12px; padding: 16px; margin-bottom: 20px; }
    .amount-label { font-size: 12px; color: #6b7280; margin-bottom: 4px; }
    .amount { font-size: 28px; font-weight: 700; color: #111827; }
    .row { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px dashed #f3f4f6; font-size: 13px; }
    .row:last-child { border-bottom: none; }
    .label { color: #6b7280; }
    .val { font-weight: 600; color: #111827; text-align: right; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .footer { margin-top: 20px; font-size: 11px; color: #6b7280; text-align: center; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="brand">BolBill</div>
      <div class="badge">${escapeHtml(badgeText)}</div>
    </div>
    <div class="amount-box">
      <div class="amount-label">Amount Paid</div>
      <div class="amount">${escapeHtml(formatCurrency(payment.amount))}</div>
    </div>
    <div class="row"><span class="label">Status</span><span class="val">${escapeHtml(statusText)}</span></div>
    <div class="row"><span class="label">Biller</span><span class="val">${escapeHtml(payment.biller || payment.name || '—')}</span></div>
    <div class="row"><span class="label">Description</span><span class="val">${escapeHtml(payment.name || '—')}</span></div>
    <div class="row"><span class="label">Category</span><span class="val" style="text-transform:capitalize;">${escapeHtml(payment.category || 'other')}</span></div>
    <div class="row"><span class="label">Date &amp; Time</span><span class="val">${escapeHtml(dateTime)}</span></div>
    <div class="row"><span class="label">Transaction ID</span><span class="val mono">${escapeHtml(ref)}</span></div>
    <div class="row"><span class="label">Payment Method</span><span class="val">${escapeHtml(payment.paymentMethod || 'Simulated UPI')}</span></div>
    <div class="footer">BolBill Demo Receipt · No real financial transaction occurred.</div>
  </div>
</body>
</html>`
}

export default function PaymentReceiptModal({ isOpen, onClose, payment }) {
  if (!payment) return null

  const ref = payment.transactionRef || payment.transactionId || 'RECEIPT'
  const dateTime = formatDateTime(payment)
  const isSimulated = Boolean(payment.simulated)

  const handleDownload = () => {
    const html = buildReceiptHtml(payment)
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `bolbill-receipt-${ref}.html`)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  }

  const handlePrint = () => {
    const popup = window.open('', '_blank', 'width=560,height=720')
    if (!popup) {
      window.print()
      return
    }
    popup.document.open()
    popup.document.write(buildReceiptHtml(payment))
    popup.document.close()
    popup.focus()
    setTimeout(() => {
      popup.print()
    }, 200)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Payment Receipt"
      subtitle="Transaction confirmation and summary"
      size="md"
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-brand-50 to-indigo-50/50 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900 leading-none">BolBill</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Payment Receipt</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-amber-800 uppercase">
              <ShieldAlert className="w-3 h-3" />
              {isSimulated ? 'SIMULATED TRANSACTION' : 'DEMO RECORD'}
            </span>
          </div>

          <div className="p-5 space-y-4">
            <div className="text-center rounded-xl bg-gray-50 border border-gray-100 py-4 px-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-green-700 bg-green-50 px-2.5 py-0.5 rounded-full mb-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isSimulated ? 'Paid (Simulated)' : 'Paid'}
              </div>
              <p className="text-3xl font-bold text-gray-900">{formatCurrency(payment.amount)}</p>
            </div>

            <div className="divide-y divide-gray-100 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-gray-500">Biller Name</span>
                <span className="font-semibold text-gray-900">{payment.biller || payment.name || '—'}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-gray-500">Description</span>
                <span className="font-medium text-gray-800 text-right">{payment.name || '—'}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-gray-500">Category</span>
                <span className="font-medium text-gray-800 capitalize">{payment.category || 'other'}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-gray-500">Date &amp; Time</span>
                <span className="font-medium text-gray-800">{dateTime}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-gray-500">Transaction ID</span>
                <span className="font-mono text-xs font-semibold text-gray-800">{ref}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-gray-500">Payment Method</span>
                <span className="font-medium text-brand-700">{payment.paymentMethod || 'Simulated UPI'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleDownload} className="btn-secondary">
              <Download className="w-4 h-4" />
              Download Receipt
            </button>
            <button type="button" onClick={handlePrint} className="btn-secondary">
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
          </div>
          <button type="button" onClick={onClose} className="btn-primary">
            Close
          </button>
        </div>
      </div>
    </Modal>
  )
}
