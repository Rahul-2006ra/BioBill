import { Router } from 'express'
import { successResponse } from '../utils/response.js'
import { listItems } from '../services/dataStore.js'

const router = Router()

function filterAndSortPayments(payments, query = {}) {
  let result = [...payments]
  const { search, method, category } = query

  if (typeof method === 'string' && method.trim() && method !== 'all') {
    const methodLower = method.trim().toLowerCase()
    result = result.filter(p => (p.paymentMethod || '').toLowerCase() === methodLower)
  }

  if (typeof category === 'string' && category.trim() && category !== 'all') {
    const catLower = category.trim().toLowerCase()
    result = result.filter(p => (p.category || '').toLowerCase() === catLower)
  }

  if (typeof search === 'string' && search.trim()) {
    const q = search.trim().toLowerCase()
    result = result.filter(p =>
      (p.biller || '').toLowerCase().includes(q) ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.transactionRef || '').toLowerCase().includes(q)
    )
  }

  result.sort((a, b) => {
    const dateDiff = String(b.paymentDate || '').localeCompare(String(a.paymentDate || ''))
    if (dateDiff !== 0) return dateDiff
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
  })

  return result
}

function escapeCsvCell(value) {
  let str = String(value ?? '')
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

router.get('/', async (req, res, next) => {
  try {
    const payments = await listItems('payments')
    const filtered = filterAndSortPayments(payments, req.query)
    return successResponse(res, filtered)
  } catch (err) {
    next(err)
  }
})

router.get('/export', async (req, res, next) => {
  try {
    const payments = await listItems('payments')
    const filtered = filterAndSortPayments(payments, req.query)

    const headers = [
      'Date',
      'Biller',
      'Description',
      'Category',
      'Amount',
      'Payment Method',
      'Transaction Reference',
      'Simulated',
    ]

    const rows = filtered.map(p => [
      p.paymentDate || '',
      p.biller || '',
      p.name || '',
      p.category || '',
      p.amount ?? 0,
      p.paymentMethod || '',
      p.transactionRef || '',
      p.simulated ? 'Yes' : 'No',
    ])

    const csv = [headers, ...rows]
      .map(row => row.map(escapeCsvCell).join(','))
      .join('\n')

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="bolbill-payments.csv"')
    return res.status(200).send(csv)
  } catch (err) {
    next(err)
  }
})

export default router
