import { Router } from 'express'
import { successResponse, errorResponse } from '../utils/response.js'
import { getItem, createItem, updateItem } from '../services/dataStore.js'
import { SUPPORTED_LANGUAGES } from '../services/voiceIntentEngine.js'
import { validateAmount, validateText } from '../utils/validators.js'

const router = Router()

const DEFAULT_PREFS = {
  id: 'default',
  language: 'en',
  notificationsEnabled: true,
  monthlyBudget: 20000,
  currency: 'INR',
}

async function getOrCreatePreferences() {
  const existing = await getItem('preferences', 'default')
  if (existing) return existing
  return createItem('preferences', { ...DEFAULT_PREFS })
}

router.get('/', async (req, res, next) => {
  try {
    const prefs = await getOrCreatePreferences()
    return successResponse(res, prefs)
  } catch (err) {
    next(err)
  }
})

router.put('/', async (req, res, next) => {
  try {
    const { language, notificationsEnabled, monthlyBudget, currency } = req.body || {}
    const patch = {}

    if (language !== undefined) {
      const valid = SUPPORTED_LANGUAGES.some(l => l.code === language)
      if (!valid) {
        return errorResponse(res, `Unsupported language code: ${language}`, 400)
      }
      patch.language = language
    }

    if (notificationsEnabled !== undefined) {
      patch.notificationsEnabled = Boolean(notificationsEnabled)
    }

    if (monthlyBudget !== undefined) {
      const budgetCheck = validateAmount(monthlyBudget, { min: 100, max: 10_000_000, field: 'monthlyBudget' })
      if (!budgetCheck.valid) return errorResponse(res, budgetCheck.error, 400)
      patch.monthlyBudget = budgetCheck.value
    }

    if (currency !== undefined) {
      const currCheck = validateText(currency, { field: 'currency', required: true, maxLen: 10 })
      if (!currCheck.valid) return errorResponse(res, currCheck.error, 400)
      patch.currency = currCheck.value
    }

    await getOrCreatePreferences()
    const updated = await updateItem('preferences', 'default', patch)
    return successResponse(res, updated, 'Preferences updated')
  } catch (err) {
    next(err)
  }
})

export default router
