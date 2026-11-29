import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getDb } from '../config/firebase.js'
import {
  mockBills,
  mockExpenses,
  mockReminders,
  mockPayments,
  mockPreferences,
} from './mockData.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.resolve(__dirname, '../data')
const STORE_PATH = path.join(DATA_DIR, 'store.json')

const DEFAULT_STORE = {
  bills: mockBills,
  expenses: mockExpenses,
  reminders: mockReminders,
  payments: mockPayments,
  preferences: mockPreferences,
}

let writeQueue = Promise.resolve()

export function getStorageMode() {
  return getDb() ? 'firestore' : 'local-mock'
}

export function getStorageLabel() {
  return getDb() ? 'Firebase Firestore Connected' : 'Local Persistent Demo Mode'
}

async function ensureStoreFile() {
  await fs.mkdir(DATA_DIR, { recursive: true })
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8')
    const parsed = JSON.parse(raw)
    let dirty = false
    for (const key of Object.keys(DEFAULT_STORE)) {
      if (!Array.isArray(parsed[key])) {
        parsed[key] = structuredClone(DEFAULT_STORE[key])
        dirty = true
      }
    }
    if (dirty) {
      await fs.writeFile(STORE_PATH, JSON.stringify(parsed, null, 2), 'utf8')
    }
    return parsed
  } catch (err) {
    if (err.code !== 'ENOENT' && !(err instanceof SyntaxError)) {
      throw err
    }
    const seeded = structuredClone(DEFAULT_STORE)
    await fs.writeFile(STORE_PATH, JSON.stringify(seeded, null, 2), 'utf8')
    return seeded
  }
}

async function readStore() {
  return ensureStoreFile()
}

function withWriteLock(fn) {
  const next = writeQueue.then(fn, fn)
  writeQueue = next.catch(() => {})
  return next
}

async function writeStore(store) {
  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2), 'utf8')
}

export async function listItems(collection) {
  const db = getDb()
  if (db) {
    try {
      const snap = await db.collection(collection).get()
      return snap.docs.map(d => ({ id: d.id, ...d.data() }))
    } catch (err) {
      console.warn(`[dataStore] Firestore listItems(${collection}) failed, falling back to local JSON:`, err.message)
    }
  }
  const store = await readStore()
  return store[collection] ? [...store[collection]] : []
}

export async function getItem(collection, id) {
  const db = getDb()
  if (db) {
    try {
      const doc = await db.collection(collection).doc(String(id)).get()
      if (!doc.exists) return null
      return { id: doc.id, ...doc.data() }
    } catch (err) {
      console.warn(`[dataStore] Firestore getItem(${collection}, ${id}) failed, falling back to local JSON:`, err.message)
    }
  }
  const store = await readStore()
  const items = store[collection] || []
  return items.find(item => String(item.id) === String(id)) || null
}

export async function createItem(collection, data) {
  const db = getDb()
  const payload = {
    ...data,
    createdAt: data.createdAt || new Date().toISOString(),
  }
  if (db) {
    try {
      const ref = await db.collection(collection).add(payload)
      return { id: ref.id, ...payload }
    } catch (err) {
      console.warn(`[dataStore] Firestore createItem(${collection}) failed, falling back to local JSON:`, err.message)
    }
  }
  return withWriteLock(async () => {
    const store = await readStore()
    if (!Array.isArray(store[collection])) store[collection] = []
    const item = { id: data.id ? String(data.id) : `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ...payload }
    store[collection].push(item)
    await writeStore(store)
    return item
  })
}

export async function updateItem(collection, id, patch) {
  const db = getDb()
  const updates = {
    ...patch,
    updatedAt: new Date().toISOString(),
  }
  if (db) {
    try {
      const ref = db.collection(collection).doc(String(id))
      const doc = await ref.get()
      if (!doc.exists) return null
      await ref.update(updates)
      return { id: doc.id, ...doc.data(), ...updates }
    } catch (err) {
      console.warn(`[dataStore] Firestore updateItem(${collection}, ${id}) failed, falling back to local JSON:`, err.message)
    }
  }
  return withWriteLock(async () => {
    const store = await readStore()
    const items = store[collection] || []
    const index = items.findIndex(item => String(item.id) === String(id))
    if (index === -1) return null
    const updated = { ...items[index], ...updates, id: items[index].id }
    items[index] = updated
    await writeStore(store)
    return updated
  })
}

export async function deleteItem(collection, id) {
  const db = getDb()
  if (db) {
    try {
      const ref = db.collection(collection).doc(String(id))
      const doc = await ref.get()
      if (!doc.exists) return false
      await ref.delete()
      return true
    } catch (err) {
      console.warn(`[dataStore] Firestore deleteItem(${collection}, ${id}) failed, falling back to local JSON:`, err.message)
    }
  }
  return withWriteLock(async () => {
    const store = await readStore()
    const items = store[collection] || []
    const index = items.findIndex(item => String(item.id) === String(id))
    if (index === -1) return false
    items.splice(index, 1)
    await writeStore(store)
    return true
  })
}

export async function payBillAtomic(billId, { paymentMethod = 'Simulated UPI', expectedAmount } = {}) {
  const db = getDb()
  if (db) {
    try {
      const billRef = db.collection('bills').doc(String(billId))
      return await db.runTransaction(async (tx) => {
        const billDoc = await tx.get(billRef)
        if (!billDoc.exists) {
          return { error: { status: 404, message: 'Bill not found' } }
        }
        const bill = { id: billDoc.id, ...billDoc.data() }
        if (bill.status === 'paid') {
          return { error: { status: 409, message: 'Bill is already paid for this cycle' } }
        }
        if (expectedAmount !== undefined && expectedAmount !== null) {
          const expected = Number(expectedAmount)
          if (!Number.isFinite(expected) || Math.abs(expected - Number(bill.amount)) > 0.01) {
            return { error: { status: 400, message: `Amount mismatch: actual bill amount is ₹${bill.amount}` } }
          }
        }
        const nowIso = new Date().toISOString()
        const currentCycle = nowIso.slice(0, 7)
        const existingPaySnap = await tx.get(
          db.collection('payments').where('billId', '==', String(bill.id))
        )
        const duplicate = existingPaySnap.docs.some(d =>
          String(d.data()?.paymentDate || '').startsWith(currentCycle)
        )
        if (duplicate) {
          return { error: { status: 409, message: 'A payment for this bill has already been recorded in the current cycle' } }
        }

        const updatedBill = { ...bill, status: 'paid', paidAt: nowIso, updatedAt: nowIso }
        tx.update(billRef, { status: 'paid', paidAt: nowIso, updatedAt: nowIso })

        const payRef = db.collection('payments').doc()
        const payment = {
          id: payRef.id,
          billId: bill.id,
          biller: bill.provider || bill.name,
          name: bill.name,
          amount: Number(bill.amount),
          paymentDate: nowIso.slice(0, 10),
          paidAt: nowIso,
          category: bill.category || 'other',
          paymentMethod,
          transactionRef: `SIM-${Date.now()}`,
          simulated: true,
          createdAt: nowIso,
        }
        tx.set(payRef, payment)
        return { bill: updatedBill, payment }
      })
    } catch (err) {
      console.warn('[dataStore] Firestore payBillAtomic failed, falling back to local JSON:', err.message)
    }
  }

  return withWriteLock(async () => {
    const store = await readStore()
    const bills = store.bills || []
    const payments = store.payments || []
    const idx = bills.findIndex(b => String(b.id) === String(billId))
    if (idx === -1) {
      return { error: { status: 404, message: 'Bill not found' } }
    }
    const bill = bills[idx]
    if (bill.status === 'paid') {
      return { error: { status: 409, message: 'Bill is already paid for this cycle' } }
    }
    if (expectedAmount !== undefined && expectedAmount !== null) {
      const expected = Number(expectedAmount)
      if (!Number.isFinite(expected) || Math.abs(expected - Number(bill.amount)) > 0.01) {
        return { error: { status: 400, message: `Amount mismatch: actual bill amount is ₹${bill.amount}` } }
      }
    }

    const nowIso = new Date().toISOString()
    const currentCycle = nowIso.slice(0, 7)
    const duplicate = payments.some(
      p => String(p.billId) === String(bill.id) && String(p.paymentDate || '').startsWith(currentCycle)
    )
    if (duplicate) {
      return { error: { status: 409, message: 'A payment for this bill has already been recorded in the current cycle' } }
    }

    const updatedBill = {
      ...bill,
      status: 'paid',
      paidAt: nowIso,
      updatedAt: nowIso,
    }
    bills[idx] = updatedBill

    const payment = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      billId: bill.id,
      biller: bill.provider || bill.name,
      name: bill.name,
      amount: Number(bill.amount),
      paymentDate: nowIso.slice(0, 10),
      paidAt: nowIso,
      category: bill.category || 'other',
      paymentMethod,
      transactionRef: `SIM-${Date.now()}`,
      simulated: true,
      createdAt: nowIso,
    }
    payments.push(payment)
    store.bills = bills
    store.payments = payments
    await writeStore(store)
    return { bill: updatedBill, payment }
  })
}
