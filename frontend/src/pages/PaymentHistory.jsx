import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { CheckCircle2, Download, Search, History, Info, FileText } from 'lucide-react'
import { paymentsApi, billsApi } from '../services/api'
import { useApp } from '../context/AppContext'
import { formatCurrency, formatDate } from '../utils/formatters'
import PaymentOverview from '../components/payments/PaymentOverview'
import UpiPaymentModal from '../components/payments/UpiPaymentModal'
import PaymentReceiptModal from '../components/payments/PaymentReceiptModal'
import EmptyState from '../components/common/EmptyState'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ErrorBanner from '../components/common/ErrorBanner'
import clsx from 'clsx'

const mockHistory = [
  { id: '1', billId: '3', biller: 'Airtel', name: 'Mobile Recharge', amount: 349, paymentDate: '2026-11-24', category: 'mobile', paymentMethod: 'UPI', transactionRef: 'UPI20261124001', simulated: false },
  { id: '2', billId: '1', biller: 'TATA Power', name: 'Electricity Bill', amount: 1720, paymentDate: '2026-10-15', category: 'utilities', paymentMethod: 'NetBanking', transactionRef: 'NB20261015002', simulated: false },
  { id: '3', billId: '2', biller: 'Jio', name: 'Internet - Jio Fiber', amount: 999, paymentDate: '2026-10-10', category: 'internet', paymentMethod: 'UPI', transactionRef: 'UPI20261010003', simulated: false },
]

const mockBills = [
  { id: '1', name: 'Electricity Bill', amount: 1850, dueDate: '2026-12-05', status: 'pending', category: 'utilities', provider: 'TATA Power', recurring: true },
  { id: '2', name: 'Internet - Jio Fiber', amount: 999, dueDate: '2026-12-10', status: 'upcoming', category: 'internet', provider: 'Jio', recurring: true },
  { id: '3', name: 'Mobile Recharge', amount: 349, dueDate: '2026-11-25', status: 'paid', paidAt: '2026-11-24T10:30:00.000Z', category: 'mobile', provider: 'Airtel', recurring: true },
  { id: '4', name: 'DTH Subscription', amount: 450, dueDate: '2026-12-18', status: 'upcoming', category: 'entertainment', provider: 'Tata Play', recurring: true },
  { id: '5', name: 'Cooking Gas', amount: 925, dueDate: '2026-11-22', status: 'overdue', category: 'gas', provider: 'Indane', recurring: false },
  { id: '6', name: 'Water Bill', amount: 320, dueDate: '2026-12-12', status: 'upcoming', category: 'water', provider: 'BMC', recurring: true },
]

const methodColors = {
  UPI: 'badge-green',
  'Simulated UPI': 'badge-green',
  'Simulated UPI · GPay': 'badge-green',
  'Simulated UPI · PhonePe': 'badge-green',
  'Simulated UPI · BHIM': 'badge-green',
  'Simulated NetBanking': 'badge-blue',
  NetBanking: 'badge-blue',
  Card: 'badge-indigo',
  Cash: 'badge-yellow',
}

const DEFAULT_METHODS = ['UPI', 'NetBanking', 'Card', 'Cash']
const CATEGORY_FILTERS = [
  { value: 'all', label: 'All Categories' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'internet', label: 'Internet' },
  { value: 'mobile', label: 'Mobile' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'gas', label: 'Gas' },
  { value: 'water', label: 'Water' },
  { value: 'groceries', label: 'Groceries' },
  { value: 'fuel', label: 'Fuel' },
  { value: 'other', label: 'Other' },
]

function escapeCsvCell(value) {
  let str = String(value ?? '')
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
}

function buildClientCsv(rows) {
  const headers = ['Date', 'Biller', 'Description', 'Category', 'Amount', 'Payment Method', 'Transaction Reference', 'Simulated']
  const lines = rows.map(p => [
    p.paymentDate || p.date || '',
    p.biller || '',
    p.name || '',
    p.category || '',
    p.amount ?? 0,
    p.paymentMethod || '',
    p.transactionRef || p.transactionId || '',
    p.simulated ? 'Yes' : 'No',
  ])
  return [headers, ...lines].map(r => r.map(escapeCsvCell).join(',')).join('\n')
}

export default function PaymentHistory() {
  const { addNotification } = useApp()
  const [history, setHistory] = useState([])
  const [bills, setBills] = useState([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [storageMode, setStorageMode] = useState(null)

  const [search, setSearch] = useState('')
  const [methodFilter, setMethodFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const [payingBill, setPayingBill] = useState(null)
  const [selectedReceipt, setSelectedReceipt] = useState(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setFetchError('')
    try {
      const [payRes, billsRes] = await Promise.all([
        paymentsApi.getAll(),
        billsApi.getAll().catch(() => null),
      ])
      const payList = Array.isArray(payRes?.data?.data) ? payRes.data.data : mockHistory
      setHistory(payList)
      setStorageMode(payRes?.data?.storageMode || billsRes?.data?.storageMode || null)

      const billsList = Array.isArray(billsRes?.data?.data) ? billsRes.data.data : mockBills
      setBills(billsList)
    } catch (err) {
      setHistory(mockHistory)
      setBills(mockBills)
      setStorageMode(null)
      setFetchError(
        err?.message
          ? `Unable to load payment history from server (${err.message}). Showing offline sample data.`
          : 'Unable to connect to the server. Showing offline sample data.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const methodOptions = useMemo(() => {
    const set = new Set(DEFAULT_METHODS)
    history.forEach(tx => {
      if (tx.paymentMethod) set.add(tx.paymentMethod)
    })
    return ['all', ...Array.from(set)]
  }, [history])

  const filtered = history
    .filter(tx => methodFilter === 'all' || (tx.paymentMethod || '').toLowerCase() === methodFilter.toLowerCase())
    .filter(tx => categoryFilter === 'all' || (tx.category || 'other').toLowerCase() === categoryFilter.toLowerCase())
    .filter(tx => {
      if (!search) return true
      const q = search.toLowerCase()
      return (
        (tx.biller || '').toLowerCase().includes(q) ||
        (tx.name || '').toLowerCase().includes(q) ||
        (tx.transactionRef || tx.transactionId || '').toLowerCase().includes(q)
      )
    })

  const total = filtered.reduce((s, h) => s + Number(h.amount || 0), 0)

  const handlePaymentSuccess = async ({ bill: updatedBill, payment, storageMode: mode }) => {
    if (updatedBill) {
      setBills(prev => prev.map(b => (b.id === updatedBill.id ? updatedBill : b)))
    }
    if (payment) {
      setHistory(prev => [payment, ...prev])
    }
    const resolvedMode = mode || storageMode
    if (resolvedMode) setStorageMode(resolvedMode)
    addNotification({
      type: 'success',
      message: `Simulated payment recorded for ${updatedBill?.name || 'bill'}${resolvedMode === 'local-mock' ? ' (Local Persistent Demo Mode)' : ''}`,
    })

    try {
      const [payRes, billsRes] = await Promise.all([
        paymentsApi.getAll(),
        billsApi.getAll(),
      ])
      if (Array.isArray(payRes?.data?.data)) setHistory(payRes.data.data)
      if (Array.isArray(billsRes?.data?.data)) setBills(billsRes.data.data)
    } catch {
      // Keep optimistic updates if refresh fails
    }
  }

  const handleExportCsv = async () => {
    if (exporting) return
    setExporting(true)
    try {
      let blob
      try {
        const res = await paymentsApi.exportCsv()
        blob = res?.data instanceof Blob ? res.data : new Blob([res?.data || buildClientCsv(filtered)], { type: 'text/csv;charset=utf-8;' })
      } catch {
        blob = new Blob([buildClientCsv(filtered)], { type: 'text/csv;charset=utf-8;' })
      }

      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'bolbill-payments.csv')
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)

      addNotification({
        type: 'success',
        message: `Exported bolbill-payments.csv${storageMode === 'local-mock' ? ' (Local Persistent Demo Mode)' : ''}`,
      })
    } catch (err) {
      addNotification({ type: 'error', message: err.message || 'Failed to export CSV' })
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Payments &amp; History</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {filtered.length} transactions · {formatCurrency(total)} completed
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={exporting || loading}
          className="btn-secondary self-start"
        >
          <Download className="w-4 h-4" />
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      {fetchError && <ErrorBanner message={fetchError} onRetry={loadData} />}

      {!fetchError && storageMode === 'local-mock' && (
        <div className="flex items-center gap-2 rounded-xl bg-amber-50/80 border border-amber-200/70 px-4 py-2.5 text-xs text-amber-800">
          <Info className="w-4 h-4 shrink-0" />
          <span>Local Persistent Demo Mode — payments shown include simulated transactions saved locally.</span>
        </div>
      )}

      {loading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" />
        </div>
      ) : (
        <>
          <PaymentOverview
            bills={bills}
            payments={history}
            onPayBill={(bill) => setPayingBill(bill)}
          />

          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2 flex-1">
                <Search className="w-4 h-4 text-gray-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Search by biller, name, or reference..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="bg-transparent text-sm outline-none flex-1 placeholder-gray-400"
                />
              </div>

              <select
                value={methodFilter}
                onChange={e => setMethodFilter(e.target.value)}
                className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-brand-500"
                aria-label="Filter by payment method"
              >
                {methodOptions.map(m => (
                  <option key={m} value={m}>{m === 'all' ? 'All Methods' : m}</option>
                ))}
              </select>

              <select
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
                className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-brand-500"
                aria-label="Filter by category"
              >
                {CATEGORY_FILTERS.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>

            <div className="card divide-y divide-gray-50">
              {filtered.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={History}
                    title="No payments found"
                    description="Try adjusting your search or filter criteria."
                  />
                </div>
              ) : (
                filtered.map(tx => {
                  const ref = tx.transactionRef || tx.transactionId || '—'
                  const dateVal = tx.paidAt || tx.paymentDate || tx.date
                  return (
                    <div key={tx.id} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50/50 transition-colors">
                      <div className="w-9 h-9 bg-green-50 rounded-xl flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium text-gray-900 truncate">{tx.name}</p>
                          {tx.simulated && (
                            <span className="badge text-[10px] bg-amber-50 text-amber-700 border border-amber-200/70">
                              Simulated
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          {tx.biller && <span className="text-xs text-gray-500 font-medium">{tx.biller}</span>}
                          {tx.biller && <span className="text-gray-200">·</span>}
                          <span className="text-xs text-gray-400">
                            {formatDate(dateVal, tx.paidAt ? 'dd MMM yyyy, hh:mm a' : 'dd MMM yyyy')}
                          </span>
                          <span className="text-gray-200">·</span>
                          <span className="text-xs text-gray-400 font-mono">{ref}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0 flex flex-col items-end gap-1">
                        <p className="text-sm font-bold text-gray-900">{formatCurrency(tx.amount)}</p>
                        <span className={clsx('badge text-xs', methodColors[tx.paymentMethod] || 'badge-indigo')}>
                          {tx.paymentMethod}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedReceipt(tx)}
                        className="btn-secondary text-xs px-2.5 py-1.5 shrink-0"
                        title="View Receipt"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Receipt
                      </button>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </>
      )}

      <UpiPaymentModal
        isOpen={Boolean(payingBill)}
        onClose={() => setPayingBill(null)}
        bill={payingBill}
        onPaymentSuccess={handlePaymentSuccess}
      />

      <PaymentReceiptModal
        isOpen={Boolean(selectedReceipt)}
        onClose={() => setSelectedReceipt(null)}
        payment={selectedReceipt}
      />
    </div>
  )
}
