import { Router } from 'express'
import { successResponse, errorResponse } from '../utils/response.js'
import {
  listItems,
  getItem,
  createItem,
  updateItem,
  deleteItem,
} from '../services/dataStore.js'
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  validateText,
  validateAmount,
  validateDateStr,
  validateAllowlist,
} from '../utils/validators.js'

const router = Router()

router.get('/summary', async (req, res, next) => {
  try {
    const expenses = await listItems('expenses')
    const categoryMap = new Map()
    let totalAmount = 0

    for (const exp of expenses) {
      const amount = Number(exp.amount) || 0
      totalAmount += amount
      const cat = exp.category || 'other'
      const current = categoryMap.get(cat) || { category: cat, amount: 0, count: 0 }
      current.amount += amount
      current.count += 1
      categoryMap.set(cat, current)
    }

    const byCategory = Array.from(categoryMap.values()).sort((a, b) => b.amount - a.amount)

    return successResponse(res, {
      totalAmount,
      count: expenses.length,
      byCategory,
    })
  } catch (err) {
    next(err)
  }
})

router.get('/', async (req, res, next) => {
  try {
    let expenses = await listItems('expenses')
    const { category, search } = req.query

    if (typeof category === 'string' && category.trim() && category !== 'all') {
      const catLower = category.trim().toLowerCase()
      expenses = expenses.filter(e => (e.category || '').toLowerCase() === catLower)
    }

    if (typeof search === 'string' && search.trim()) {
      const q = search.trim().toLowerCase()
      expenses = expenses.filter(e =>
        (e.description || '').toLowerCase().includes(q) ||
        (e.category || '').toLowerCase().includes(q) ||
        (e.paymentMethod || '').toLowerCase().includes(q)
      )
    }

    expenses.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))

    return successResponse(res, expenses)
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const expense = await getItem('expenses', req.params.id)
    if (!expense) return errorResponse(res, 'Expense not found', 404)
    return successResponse(res, expense)
  } catch (err) {
    next(err)
  }
})

router.post('/', async (req, res, next) => {
  try {
    const { description, amount, category, date, paymentMethod = 'UPI' } = req.body || {}

    const descCheck = validateText(description, { field: 'description', required: true, maxLen: 160 })
    if (!descCheck.valid) return errorResponse(res, descCheck.error, 400)

    const amountCheck = validateAmount(amount, { min: 0.01, max: 10_000_000, field: 'amount' })
    if (!amountCheck.valid) return errorResponse(res, amountCheck.error, 400)

    const catCheck = validateAllowlist(category, EXPENSE_CATEGORIES, 'category')
    if (!catCheck.valid) return errorResponse(res, catCheck.error, 400)

    const dateCheck = validateDateStr(date, 'date')
    if (!dateCheck.valid) return errorResponse(res, dateCheck.error, 400)

    const methodCheck = validateAllowlist(paymentMethod, PAYMENT_METHODS, 'paymentMethod')
    if (!methodCheck.valid) return errorResponse(res, methodCheck.error, 400)

    const existing = await listItems('expenses')
    const duplicate = existing.some(
      e =>
        String(e.description || '').trim().toLowerCase() === descCheck.value.toLowerCase() &&
        Number(e.amount) === amountCheck.value &&
        String(e.date || '').trim() === dateCheck.value &&
        String(e.category || '').trim().toLowerCase() === catCheck.value.toLowerCase()
    )
    if (duplicate) {
      return errorResponse(res, 'An identical expense already exists for this date and category', 409)
    }

    const created = await createItem('expenses', {
      description: descCheck.value,
      amount: amountCheck.value,
      category: catCheck.value,
      date: dateCheck.value,
      paymentMethod: methodCheck.value,
    })

    return successResponse(res, created, 'Expense created', 201)
  } catch (err) {
    next(err)
  }
})

router.put('/:id', async (req, res, next) => {
  try {
    const existing = await getItem('expenses', req.params.id)
    if (!existing) return errorResponse(res, 'Expense not found', 404)

    const { description, amount, category, date, paymentMethod } = req.body || {}
    const patch = {}

    if (description !== undefined) {
      const check = validateText(description, { field: 'description', required: true, maxLen: 160 })
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.description = check.value
    }
    if (amount !== undefined) {
      const check = validateAmount(amount, { min: 0.01, max: 10_000_000, field: 'amount' })
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.amount = check.value
    }
    if (category !== undefined) {
      const check = validateAllowlist(category, EXPENSE_CATEGORIES, 'category')
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.category = check.value
    }
    if (date !== undefined) {
      const check = validateDateStr(date, 'date')
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.date = check.value
    }
    if (paymentMethod !== undefined) {
      const check = validateAllowlist(paymentMethod, PAYMENT_METHODS, 'paymentMethod')
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.paymentMethod = check.value
    }

    const updated = await updateItem('expenses', req.params.id, patch)
    return successResponse(res, updated, 'Expense updated')
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await deleteItem('expenses', req.params.id)
    if (!deleted) return errorResponse(res, 'Expense not found', 404)
    return successResponse(res, null, 'Expense deleted')
  } catch (err) {
    next(err)
  }
})

export default router
