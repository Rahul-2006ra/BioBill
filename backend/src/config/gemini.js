import { GoogleGenAI } from '@google/genai'

let ai = null

export const ALLOWED_INTENTS = [
  'bill_query',
  'bills_upcoming',
  'bills_paid',
  'expense_total',
  'expense_category',
  'expense_compare',
  'expense_highest',
  'reminder_create',
  'reminder_list',
  'reminder_complete',
  'payment_initiate',
  'payment_cancel',
  'explain_bill_increase',
  'explain_spending_change',
  'explain_priority_bill',
  'clarify',
  'unknown',
]

function getGeminiTimeoutMs() {
  const val = Number(process.env.GEMINI_TIMEOUT_MS)
  return Number.isFinite(val) && val > 0 ? val : 25000
}
const FALLBACK_MODELS = ['gemini-3.8-flash']

const geminiState = {
  configured: false,
  connected: false,
  model: null,
  status: 'uninitialized',
  lastError: null,
  lastCheckedAt: null,
}

function getPrimaryModel() {
  return process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite'
}

function sanitizeErrorMessage(raw) {
  return String(raw || 'Unknown Gemini error')
    .replace(/([?&](?:key|api_key|token)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/\b(?:AIza|AQ\.)[A-Za-z0-9_-]{12,}\b/g, '[REDACTED]')
    .slice(0, 200)
}

function classifyGeminiError(err) {
  if (!err) return 'api_error'
  const msg = String(err.message || err).toLowerCase()
  const status = err.status || err.statusCode

  if (err.code === 'TIMEOUT' || msg.includes('timed out') || msg.includes('timeout')) {
    return 'timeout'
  }
  if (status === 429 || msg.includes('quota') || msg.includes('resource_exhausted') || msg.includes('rate limit')) {
    return 'quota_exceeded'
  }
  if (status === 401 || status === 403 || msg.includes('api key') || msg.includes('permission_denied') || msg.includes('unauthorized') || msg.includes('unauthenticated')) {
    return 'auth_error'
  }
  if (status === 404 || msg.includes('not found') || msg.includes('unsupported') || msg.includes('model')) {
    return 'model_unavailable'
  }
  return 'api_error'
}

function withTimeout(promise, ms = getGeminiTimeoutMs()) {
  let timer
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`Gemini request timed out after ${ms}ms`)
      err.code = 'TIMEOUT'
      reject(err)
    }, ms)
  })
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer))
}

export function initGemini() {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey || apiKey === 'your-gemini-api-key') {
    geminiState.configured = false
    geminiState.connected = false
    geminiState.model = null
    geminiState.status = 'missing_key'
    geminiState.lastError = 'GEMINI_API_KEY not configured'
    console.warn('[Gemini] No API key configured. Voice AI features will use local parser.')
    return null
  }
  ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: getGeminiTimeoutMs() } })
  geminiState.configured = true
  geminiState.model = getPrimaryModel()
  geminiState.status = 'configured'
  geminiState.lastError = null
  console.log(`[Gemini] @google/genai client initialized (model: ${geminiState.model}).`)
  return ai
}

export function getGemini() {
  return ai
}

export function getGeminiStatus() {
  return { ...geminiState }
}

async function generateWithFallback(requestBuilder) {
  if (!ai) {
    return { response: null, model: null, errorReason: 'missing_key', errorMessage: 'GEMINI_API_KEY not configured' }
  }

  const primary = getPrimaryModel()
  const modelsToTry = [primary, ...FALLBACK_MODELS.filter(m => m !== primary)]
  let lastReason = 'api_error'
  let lastMessage = ''

  for (const model of modelsToTry) {
    try {
      const response = await withTimeout(requestBuilder(model))
      geminiState.connected = true
      geminiState.model = model
      geminiState.status = 'connected'
      geminiState.lastError = null
      geminiState.lastCheckedAt = new Date().toISOString()
      return { response, model, errorReason: null }
    } catch (err) {
      lastReason = classifyGeminiError(err)
      lastMessage = sanitizeErrorMessage(err.message)
      console.warn(`[Gemini] Call failed for ${model} (${lastReason}): ${lastMessage}`)
      if (lastReason !== 'model_unavailable') {
        break
      }
    }
  }

  geminiState.connected = false
  geminiState.status = lastReason
  geminiState.lastError = lastMessage
  geminiState.lastCheckedAt = new Date().toISOString()
  return { response: null, model: null, errorReason: lastReason, errorMessage: lastMessage }
}

export async function checkGeminiHealth() {
  if (!ai) {
    initGemini()
  }
  if (!ai) {
    geminiState.lastCheckedAt = new Date().toISOString()
    return {
      configured: false,
      connected: false,
      model: null,
      status: 'missing_key',
      lastError: 'GEMINI_API_KEY not configured',
    }
  }

  const { errorReason, model, errorMessage } = await generateWithFallback((m) =>
    ai.models.generateContent({
      model: m,
      contents: 'Reply with OK',
      config: { temperature: 0, maxOutputTokens: 8 },
    })
  )

  return {
    configured: geminiState.configured,
    connected: !errorReason,
    model: model || geminiState.model,
    status: errorReason ? errorReason : 'connected',
    lastError: errorReason ? errorMessage : null,
  }
}

export async function generateResponse(prompt, systemInstruction = '') {
  if (!ai) {
    return { text: 'AI features not configured yet.', mock: true }
  }
  const contents = systemInstruction ? `${systemInstruction}\n\n${prompt}` : prompt
  const { response, errorReason } = await generateWithFallback((model) =>
    ai.models.generateContent({
      model,
      contents,
    })
  )
  if (errorReason || !response) {
    return { text: 'AI temporarily unavailable.', mock: true, errorReason }
  }
  return { text: response.text || '', mock: false }
}

export async function generateStructuredIntent({
  transcript,
  language = 'en',
  contextSummary,
  conversationHistory = [],
}) {
  if (!ai) {
    initGemini()
  }
  if (!ai) {
    return { result: null, model: null, errorReason: 'missing_key' }
  }

  const recentHistory = Array.isArray(conversationHistory)
    ? conversationHistory.slice(-8).map(turn => ({
        role: turn.role || 'user',
        text: String(turn.text || '').slice(0, 300),
      }))
    : []

  const prompt = `You are BolBill, a multilingual voice assistant for Indian monthly bills and expenses.
You understand English, Hindi, Hinglish, Kannada, Tamil, Marathi, Telugu, Bengali, and Gujarati.

Classify the user's latest message into exactly ONE intent from:
${ALLOWED_INTENTS.join(', ')}

Rules:
1. Use RECENT CONVERSATION HISTORY to resolve pronouns and follow-ups like "it", "that", "why is it so high?", "when should I pay it?", or "pay it".
2. NEVER invent bill amounts, due dates, providers, statuses, or transaction details. Only cite facts present in CONTEXT SUMMARY.
3. For payments, NEVER mark a bill as paid directly — classify as "payment_initiate" and populate "entities.biller" so the backend verifies and triggers a confirmation modal.
4. Respond in the user's active language (${language}) in a concise, natural, spoken-friendly sentence in "responseText".
5. If the request is ambiguous or missing required info (e.g. reminder without date/time, or ambiguous bill), set "needsClarification": true and provide "clarificationQuestion".
6. Return ONLY valid JSON matching this schema:
{
  "intent": "<one of allowed intents>",
  "entities": {
    "biller": null,
    "category": null,
    "amount": null,
    "dueDate": null,
    "dueTime": null,
    "reminderTitle": null,
    "followUpSubject": null
  },
  "language": "${language}",
  "responseText": "<concise grounded reply>",
  "proposedAction": null,
  "needsClarification": false,
  "clarificationQuestion": null,
  "followUpSuggestions": []
}

CONTEXT SUMMARY:
${JSON.stringify(contextSummary)}

RECENT CONVERSATION HISTORY:
${JSON.stringify(recentHistory)}

USER TRANSCRIPT (${language}):
${transcript}`

  const { response, model, errorReason } = await generateWithFallback((m) =>
    ai.models.generateContent({
      model: m,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    })
  )

  if (errorReason || !response) {
    return { result: null, model: null, errorReason: errorReason || 'api_error' }
  }

  try {
    const rawText = response.text || ''
    const parsed = JSON.parse(rawText)
    if (!parsed || !ALLOWED_INTENTS.includes(parsed.intent)) {
      return { result: null, model, errorReason: 'invalid_schema' }
    }

    return {
      result: {
        intent: parsed.intent,
        entities: parsed.entities || {},
        language: parsed.language || language,
        responseText: typeof parsed.responseText === 'string' ? parsed.responseText : '',
        proposedAction: null,
        needsClarification: Boolean(parsed.needsClarification),
        clarificationQuestion: typeof parsed.clarificationQuestion === 'string' ? parsed.clarificationQuestion : null,
        followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
          ? parsed.followUpSuggestions.filter(s => typeof s === 'string').slice(0, 4)
          : [],
      },
      model,
      errorReason: null,
    }
  } catch (err) {
    console.warn('[Gemini] Failed to parse structured JSON:', err.message)
    return { result: null, model, errorReason: 'invalid_json' }
  }
}

export async function transcribeAudio(audioBase64, mimeType = 'audio/webm', language = 'en') {
  const { response, model, errorReason } = await generateWithFallback((m) =>
    ai.models.generateContent({
      model: m,
      contents: [
        {
          inlineData: {
            data: audioBase64,
            mimeType,
          },
        },
        {
          text: `Transcribe this spoken audio accurately into text. The speaker's selected language is "${language}" (may include Indian English, Hindi, Hinglish, or regional Indian languages). Return ONLY the plain spoken transcript text with no quotes, labels, or commentary. If no speech is audible, return an empty string.`,
        },
      ],
      config: { temperature: 0, maxOutputTokens: 256 },
    })
  )

  if (errorReason || !response) {
    return { transcript: '', model: null, errorReason: errorReason || 'api_error' }
  }

  return {
    transcript: (response.text || '').trim(),
    model,
    errorReason: null,
  }
}
