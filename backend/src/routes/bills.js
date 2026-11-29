import { Router } from 'express'
import { successResponse, errorResponse } from '../utils/response.js'
import {
  listItems,
  getItem,
  createItem,
  updateItem,
  deleteItem,
  payBillAtomic,
  getStorageMode,
} from '../services/dataStore.js'
import {
  BILL_CATEGORIES,
  BILL_STATUSES,
  PAYMENT_METHODS,
  validateText,
  validateAmount,
  validateDateStr,
  validateAllowlist,
} from '../utils/validators.js'

const router = Router()

router.get('/', async (req, res, next) => {
  try {
    const bills = await listItems('bills')
    return successResponse(res, bills)
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const bill = await getItem('bills', req.params.id)
    if (!bill) return errorResponse(res, 'Bill not found', 404)
    return successResponse(res, bill)
  } catch (err) {
    next(err)
  }
})

router.post('/', async (req, res, next) => {
  try {
    const {
      name,
      provider = '',
      amount,
      dueDate,
      category = 'other',
      status = 'upcoming',
      recurring = false,
    } = req.body || {}

    const nameCheck = validateText(name, { field: 'name', required: true, maxLen: 120 })
    if (!nameCheck.valid) return errorResponse(res, nameCheck.error, 400)

    const providerCheck = validateText(provider, { field: 'provider', required: false, maxLen: 120 })
    if (!providerCheck.valid) return errorResponse(res, providerCheck.error, 400)

    const amountCheck = validateAmount(amount, { min: 0.01, max: 10_000_000, field: 'amount' })
    if (!amountCheck.valid) return errorResponse(res, amountCheck.error, 400)

    const dateCheck = validateDateStr(dueDate, 'dueDate')
    if (!dateCheck.valid) return errorResponse(res, dateCheck.error, 400)

    const categoryCheck = validateAllowlist(category, BILL_CATEGORIES, 'category')
    if (!categoryCheck.valid) return errorResponse(res, categoryCheck.error, 400)

    const statusCheck = validateAllowlist(status, BILL_STATUSES, 'status')
    if (!statusCheck.valid) return errorResponse(res, statusCheck.error, 400)

    const existing = await listItems('bills')
    const duplicate = existing.some(
      b =>
        String(b.name || '').trim().toLowerCase() === nameCheck.value.toLowerCase() &&
        String(b.provider || '').trim().toLowerCase() === providerCheck.value.toLowerCase() &&
        String(b.dueDate || '').trim() === dateCheck.value
    )
    if (duplicate) {
      return errorResponse(res, 'A bill with the same name, provider, and dueDate already exists', 409)
    }

    const created = await createItem('bills', {
      name: nameCheck.value,
      provider: providerCheck.value,
      category: categoryCheck.value,
      amount: amountCheck.value,
      dueDate: dateCheck.value,
      status: statusCheck.value,
      recurring: Boolean(recurring),
    })

    return successResponse(res, created, 'Bill created', 201)
  } catch (err) {
    next(err)
  }
})

router.put('/:id', async (req, res, next) => {
  try {
    const existing = await getItem('bills', req.params.id)
    if (!existing) return errorResponse(res, 'Bill not found', 404)

    const { name, provider, amount, dueDate, category, status, recurring } = req.body || {}
    const patch = {}

    if (name !== undefined) {
      const check = validateText(name, { field: 'name', required: true, maxLen: 120 })
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.name = check.value
    }
    if (provider !== undefined) {
      const check = validateText(provider, { field: 'provider', required: false, maxLen: 120 })
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.provider = check.value
    }
    if (amount !== undefined) {
      const check = validateAmount(amount, { min: 0.01, max: 10_000_000, field: 'amount' })
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.amount = check.value
    }
    if (dueDate !== undefined) {
      const check = validateDateStr(dueDate, 'dueDate')
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.dueDate = check.value
    }
    if (category !== undefined) {
      const check = validateAllowlist(category, BILL_CATEGORIES, 'category')
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.category = check.value
    }
    if (status !== undefined) {
      const check = validateAllowlist(status, BILL_STATUSES, 'status')
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.status = check.value
    }
    if (recurring !== undefined) {
      patch.recurring = Boolean(recurring)
    }

    const updated = await updateItem('bills', req.params.id, patch)
    return successResponse(res, updated, 'Bill updated')
  } catch (err) {
    next(err)
  }
})

router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body || {}
    const statusCheck = validateAllowlist(status, BILL_STATUSES, 'status')
    if (!statusCheck.valid) return errorResponse(res, statusCheck.error, 400)

    const updated = await updateItem('bills', req.params.id, { status: statusCheck.value })
    if (!updated) return errorResponse(res, 'Bill not found', 404)

    return successResponse(res, updated, 'Bill status updated')
  } catch (err) {
    next(err)
  }
})

router.post('/:id/pay', async (req, res, next) => {
  try {
    if (req.body?.confirmed !== true) {
      return errorResponse(res, 'Payment must be explicitly confirmed (confirmed: true)', 400)
    }

    let paymentMethod = 'Simulated UPI'
    if (req.body?.paymentMethod !== undefined) {
      const methodCheck = validateAllowlist(req.body.paymentMethod, PAYMENT_METHODS, 'paymentMethod')
      if (!methodCheck.valid) return errorResponse(res, methodCheck.error, 400)
      paymentMethod = methodCheck.value
    }

    const result = await payBillAtomic(req.params.id, {
      paymentMethod,
      expectedAmount: req.body?.expectedAmount,
    })

    if (result.error) {
      return errorResponse(res, result.error.message, result.error.status)
    }

    return successResponse(
      res,
      { bill: result.bill, payment: result.payment, storageMode: getStorageMode() },
      'Simulated payment recorded'
    )
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await deleteItem('bills', req.params.id)
    if (!deleted) return errorResponse(res, 'Bill not found', 404)
    return successResponse(res, null, 'Bill deleted')
  } catch (err) {
    next(err)
  }
})

export default router
