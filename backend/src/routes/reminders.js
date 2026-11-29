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
  REMINDER_PRIORITIES,
  validateText,
  validateDateStr,
  validateTimeStr,
  validateAllowlist,
} from '../utils/validators.js'

const router = Router()

router.get('/', async (req, res, next) => {
  try {
    const reminders = await listItems('reminders')
    reminders.sort((a, b) => String(a.dueDate || '').localeCompare(String(b.dueDate || '')))
    return successResponse(res, reminders)
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const reminder = await getItem('reminders', req.params.id)
    if (!reminder) return errorResponse(res, 'Reminder not found', 404)
    return successResponse(res, reminder)
  } catch (err) {
    next(err)
  }
})

router.post('/', async (req, res, next) => {
  try {
    const {
      title,
      dueDate,
      dueTime = '09:00',
      billId = null,
      billName = '',
      priority = 'medium',
      done = false,
    } = req.body || {}

    const titleCheck = validateText(title, { field: 'title', required: true, maxLen: 140 })
    if (!titleCheck.valid) return errorResponse(res, titleCheck.error, 400)

    const dateCheck = validateDateStr(dueDate, 'dueDate')
    if (!dateCheck.valid) return errorResponse(res, dateCheck.error, 400)

    const timeCheck = validateTimeStr(dueTime, 'dueTime')
    if (!timeCheck.valid) return errorResponse(res, timeCheck.error, 400)

    const priorityCheck = validateAllowlist(priority, REMINDER_PRIORITIES, 'priority')
    if (!priorityCheck.valid) return errorResponse(res, priorityCheck.error, 400)

    const billNameCheck = validateText(billName, { field: 'billName', required: false, maxLen: 120 })
    if (!billNameCheck.valid) return errorResponse(res, billNameCheck.error, 400)

    const existing = await listItems('reminders')
    const duplicate = existing.some(
      r =>
        String(r.title || '').trim().toLowerCase() === titleCheck.value.toLowerCase() &&
        String(r.dueDate || '').trim() === dateCheck.value &&
        String(r.dueTime || '09:00').trim() === timeCheck.value
    )
    if (duplicate) {
      return errorResponse(res, 'A reminder with the same title, dueDate, and dueTime already exists', 409)
    }

    const created = await createItem('reminders', {
      title: titleCheck.value,
      billId: billId ? String(billId) : null,
      billName: billNameCheck.value,
      dueDate: dateCheck.value,
      dueTime: timeCheck.value,
      priority: priorityCheck.value,
      done: Boolean(done),
    })

    return successResponse(res, created, 'Reminder created', 201)
  } catch (err) {
    next(err)
  }
})

router.put('/:id', async (req, res, next) => {
  try {
    const existing = await getItem('reminders', req.params.id)
    if (!existing) return errorResponse(res, 'Reminder not found', 404)

    const { title, dueDate, dueTime, billId, billName, priority, done } = req.body || {}
    const patch = {}

    if (title !== undefined) {
      const check = validateText(title, { field: 'title', required: true, maxLen: 140 })
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.title = check.value
    }
    if (dueDate !== undefined) {
      const check = validateDateStr(dueDate, 'dueDate')
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.dueDate = check.value
    }
    if (dueTime !== undefined) {
      const check = validateTimeStr(dueTime, 'dueTime')
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.dueTime = check.value
    }
    if (billId !== undefined) {
      patch.billId = billId ? String(billId) : null
    }
    if (billName !== undefined) {
      const check = validateText(billName, { field: 'billName', required: false, maxLen: 120 })
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.billName = check.value
    }
    if (priority !== undefined) {
      const check = validateAllowlist(priority, REMINDER_PRIORITIES, 'priority')
      if (!check.valid) return errorResponse(res, check.error, 400)
      patch.priority = check.value
    }
    if (done !== undefined) {
      patch.done = Boolean(done)
    }

    const updated = await updateItem('reminders', req.params.id, patch)
    return successResponse(res, updated, 'Reminder updated')
  } catch (err) {
    next(err)
  }
})

router.patch('/:id/toggle', async (req, res, next) => {
  try {
    const existing = await getItem('reminders', req.params.id)
    if (!existing) return errorResponse(res, 'Reminder not found', 404)

    const updated = await updateItem('reminders', req.params.id, {
      done: !Boolean(existing.done),
    })

    return successResponse(res, updated, 'Reminder toggled')
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await deleteItem('reminders', req.params.id)
    if (!deleted) return errorResponse(res, 'Reminder not found', 404)
    return successResponse(res, null, 'Reminder deleted')
  } catch (err) {
    next(err)
  }
})

export default router
