import { format, formatDistanceToNow, parseISO, isValid } from 'date-fns'

// ─── Currency ────────────────────────────────────────────────────────────────
/**
 * Format a number as Indian Rupees.
 * @param {number} amount
 * @param {{ minimumFractionDigits?: number, maximumFractionDigits?: number }} opts
 * @returns {string}  e.g. "₹1,23,456.00"
 */
export function formatCurrency(amount, opts = {}) {
  if (amount == null || isNaN(amount)) return '—'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: opts.minimumFractionDigits ?? 2,
    maximumFractionDigits: opts.maximumFractionDigits ?? 2,
  }).format(amount)
}

// ─── Dates ───────────────────────────────────────────────────────────────────
/**
 * Format a date string or Date object using a format pattern.
 * @param {string|Date} date
 * @param {string} pattern  date-fns format string (default: 'dd MMM yyyy')
 * @returns {string}
 */
export function formatDate(date, pattern = 'dd MMM yyyy') {
  if (!date) return '—'
  const d = typeof date === 'string' ? parseISO(date) : date
  return isValid(d) ? format(d, pattern) : '—'
}

/**
 * Returns a human-readable relative date string, e.g. "3 days ago".
 * @param {string|Date} date
 * @returns {string}
 */
export function formatRelativeDate(date) {
  if (!date) return '—'
  const d = typeof date === 'string' ? parseISO(date) : date
  return isValid(d) ? formatDistanceToNow(d, { addSuffix: true }) : '—'
}

// ─── Bill status ─────────────────────────────────────────────────────────────
/**
 * Map a bill status string to a Tailwind badge class name.
 * @param {'paid'|'pending'|'overdue'|'upcoming'} status
 * @returns {string}
 */
export function getBillStatusColor(status) {
  switch (status?.toLowerCase()) {
    case 'paid':
      return 'badge-green'
    case 'pending':
      return 'badge-yellow'
    case 'overdue':
      return 'badge-red'
    case 'upcoming':
      return 'badge-blue'
    default:
      return 'badge-indigo'
  }
}
