export const BILL_CATEGORIES = ['utilities', 'internet', 'mobile', 'entertainment', 'gas', 'water', 'other']
export const BILL_STATUSES = ['pending', 'upcoming', 'overdue', 'paid']
export const EXPENSE_CATEGORIES = ['groceries', 'fuel', 'food', 'health', 'transport', 'utilities', 'other']
export const PAYMENT_METHODS = [
  'UPI',
  'Cash',
  'Card',
  'NetBanking',
  'Simulated UPI',
  'Simulated UPI · GPay',
  'Simulated UPI · PhonePe',
  'Simulated UPI · BHIM',
  'Simulated NetBanking',
  'Simulated Card',
]
export const REMINDER_PRIORITIES = ['high', 'medium', 'low']

export function sanitizeText(value, maxLen = 120) {
  if (typeof value !== 'string') return ''
  // Strip ASCII control characters (0x00-0x1F, 0x7F) and trim
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim()
  return cleaned.slice(0, maxLen)
}

export function validateText(value, { field = 'text', required = false, maxLen = 120 } = {}) {
  if (value === undefined || value === null) {
    if (required) return { valid: false, value: '', error: `${field} is required` }
    return { valid: true, value: '' }
  }
  if (typeof value !== 'string') {
    return { valid: false, value: '', error: `${field} must be a string` }
  }
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim()
  if (required && !cleaned) {
    return { valid: false, value: '', error: `${field} must be a non-empty string` }
  }
  if (cleaned.length > maxLen) {
    return { valid: false, value: '', error: `${field} must be at most ${maxLen} characters` }
  }
  return { valid: true, value: cleaned }
}

export function validateAmount(value, { min = 0.01, max = 10_000_000, field = 'amount' } = {}) {
  if (value === '' || value === null || value === undefined) {
    return { valid: false, value: null, error: `${field} is required` }
  }
  const num = Number(value)
  if (!Number.isFinite(num) || num < min || num > max) {
    return {
      valid: false,
      value: null,
      error: `${field} must be a finite number between ${min} and ${max}`,
    }
  }
  return { valid: true, value: num }
}

export function validateDateStr(value, field = 'date') {
  if (typeof value !== 'string') {
    return { valid: false, value: '', error: `${field} must be a valid date string` }
  }
  const trimmed = value.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed) || Number.isNaN(Date.parse(trimmed))) {
    return { valid: false, value: '', error: `${field} must be a valid YYYY-MM-DD date` }
  }
  return { valid: true, value: trimmed }
}

export function validateTimeStr(value, field = 'dueTime') {
  if (typeof value !== 'string') {
    return { valid: false, value: '', error: `${field} must be a valid HH:MM time` }
  }
  const trimmed = value.trim()
  if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(trimmed)) {
    return { valid: false, value: '', error: `${field} must be a valid 24-hour HH:MM time` }
  }
  return { valid: true, value: trimmed }
}

export function validateAllowlist(value, allowlist, field = 'value') {
  if (typeof value !== 'string' || !allowlist.includes(value.trim())) {
    return {
      valid: false,
      value: '',
      error: `${field} must be one of: ${allowlist.join(', ')}`,
    }
  }
  return { valid: true, value: value.trim() }
}
