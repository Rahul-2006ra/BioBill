import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import dotenv from 'dotenv'
import { initFirebase, getFirebaseStatus } from './config/firebase.js'
import { initGemini, getGeminiStatus } from './config/gemini.js'
import { getStorageMode, getStorageLabel } from './services/dataStore.js'
import { defaultLimiter } from './middleware/rateLimiter.js'
import { basicAuth } from './middleware/basicAuth.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import billsRouter from './routes/bills.js'
import expensesRouter from './routes/expenses.js'
import remindersRouter from './routes/reminders.js'
import paymentsRouter from './routes/payments.js'
import preferencesRouter from './routes/preferences.js'
import dashboardRouter from './routes/dashboard.js'
import voiceRouter from './routes/voice.js'

dotenv.config()

initFirebase()
initGemini()

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 3001
const isProduction = process.env.NODE_ENV === 'production'

let allowedOrigins = []
if (process.env.ALLOWED_ORIGINS) {
  allowedOrigins = process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()).filter(Boolean)
} else if (isProduction) {
  console.warn('[CORS] NODE_ENV=production and ALLOWED_ORIGINS is unset; only same-origin requests are allowed.')
} else {
  allowedOrigins = ['http://localhost:5173']
}

app.use(helmet())
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    const err = new Error('Not allowed by CORS')
    err.status = 403
    callback(err)
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))
app.use(morgan('dev'))
app.use(basicAuth)
app.use(express.json({ limit: '1mb' }))
app.use(defaultLimiter)

function healthPayload() {
  return {
    status: 'ok',
    service: 'bolbill-api',
    version: '0.1.0',
    storageMode: getStorageMode(),
    storageLabel: getStorageLabel(),
    firebase: getFirebaseStatus(),
    gemini: getGeminiStatus(),
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  }
}

app.get('/health', (req, res) => {
  res.json(healthPayload())
})

app.get('/api/health', (req, res) => {
  res.json(healthPayload())
})

app.use('/api/bills', billsRouter)
app.use('/api/expenses', expensesRouter)
app.use('/api/reminders', remindersRouter)
app.use('/api/payments', paymentsRouter)
app.use('/api/preferences', preferencesRouter)
app.use('/api/dashboard', dashboardRouter)
app.use('/api/voice', voiceRouter)

if (isProduction || process.env.SERVE_FRONTEND === 'true') {
  const frontendDist = path.resolve(__dirname, '../../frontend/dist')
  const indexHtml = path.join(frontendDist, 'index.html')
  if (fs.existsSync(indexHtml)) {
    app.use(express.static(frontendDist))
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path === '/health') {
        return next()
      }
      res.sendFile(indexHtml)
    })
  }
}

app.use(notFound)
app.use(errorHandler)

app.listen(PORT, () => {
  console.log(`\n🚀 BolBill API running on http://localhost:${PORT}`)
  console.log(`📋 Health: http://localhost:${PORT}/health (${getStorageLabel()})\n`)
})

export default app
