import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { initFirebase, getDb, getFirebaseStatus } from '../config/firebase.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BACKEND_ROOT = path.resolve(__dirname, '../..')
const STORE_PATH = path.resolve(__dirname, '../data/store.json')

dotenv.config({ path: path.join(BACKEND_ROOT, '.env') })

const COLLECTIONS = ['bills', 'expenses', 'reminders', 'payments', 'preferences']

async function main() {
  initFirebase()
  const db = getDb()

  if (!db) {
    const status = getFirebaseStatus()
    console.error('[Migrate] Firestore is not configured or failed to initialize:', status.status, status.lastError || '')
    console.error('[Migrate] Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY (or FIREBASE_SERVICE_ACCOUNT_JSON) in backend/.env')
    process.exit(1)
  }

  let raw
  try {
    raw = await fs.readFile(STORE_PATH, 'utf8')
  } catch (err) {
    console.error(`[Migrate] Could not read ${STORE_PATH}:`, err.message)
    process.exit(1)
  }

  const store = JSON.parse(raw)
  const summary = {}

  for (const col of COLLECTIONS) {
    const items = Array.isArray(store[col]) ? store[col] : []
    let inserted = 0
    let skipped = 0

    for (const item of items) {
      if (!item || item.id === undefined || item.id === null) continue
      const docRef = db.collection(col).doc(String(item.id))
      const snap = await docRef.get()
      if (snap.exists) {
        skipped += 1
        continue
      }
      await docRef.set({ ...item, id: String(item.id) })
      inserted += 1
    }

    const remoteSnap = await db.collection(col).get()
    summary[col] = {
      localCount: items.length,
      inserted,
      skipped,
      firestoreCount: remoteSnap.size,
    }
  }

  console.log('[Migrate] Completed safely (store.json preserved):')
  console.table(summary)
  process.exit(0)
}

main().catch((err) => {
  console.error('[Migrate] Unexpected error:', err.message)
  process.exit(1)
})
