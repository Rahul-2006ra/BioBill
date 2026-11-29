import { Router } from 'express'
import { voiceLimiter } from '../middleware/rateLimiter.js'
import { successResponse, errorResponse } from '../utils/response.js'
import { checkGeminiHealth } from '../config/gemini.js'
import { SUPPORTED_LANGUAGES, processVoiceCommand } from '../services/voiceIntentEngine.js'
import { sanitizeText } from '../utils/validators.js'

const router = Router()

router.get('/health', async (req, res, next) => {
  try {
    const health = await checkGeminiHealth()
    return successResponse(res, health)
  } catch (err) {
    next(err)
  }
})

router.get('/languages', (req, res) => {
  return successResponse(res, SUPPORTED_LANGUAGES)
})

router.post('/process', voiceLimiter, async (req, res, next) => {
  try {
    const { transcript, language = 'en', conversationHistory = [] } = req.body || {}
    if (transcript === undefined || transcript === null) {
      return errorResponse(res, 'transcript is required', 400)
    }
    if (typeof transcript !== 'string') {
      return errorResponse(res, 'transcript must be a string', 400)
    }
    if (transcript.length > 1000) {
      return errorResponse(res, 'transcript must be at most 1000 characters', 400)
    }

    const sanitizedHistory = Array.isArray(conversationHistory)
      ? conversationHistory.slice(-8).map(turn => ({
          role: turn?.role === 'assistant' ? 'assistant' : 'user',
          text: sanitizeText(String(turn?.text || ''), 500),
          intent: typeof turn?.intent === 'string' ? sanitizeText(turn.intent, 40) : null,
        }))
      : []

    const result = await processVoiceCommand({
      transcript: sanitizeText(transcript, 1000),
      language: typeof language === 'string' ? sanitizeText(language, 16) : 'en',
      conversationHistory: sanitizedHistory,
    })

    return successResponse(res, result)
  } catch (err) {
    next(err)
  }
})

export default router
