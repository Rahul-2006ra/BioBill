import admin from 'firebase-admin'

let db = null

const firebaseState = {
  configured: false,
  connected: false,
  projectId: null,
  status: 'uninitialized',
  lastError: null,
}

function parseServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    try {
      const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
      if (parsed && parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
        }
      }
    } catch (err) {
      throw new Error(`Invalid FIREBASE_SERVICE_ACCOUNT_JSON: ${err.message}`)
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
  const privateKey = process.env.FIREBASE_PRIVATE_KEY

  if (!projectId || projectId === 'your-firebase-project-id' || !clientEmail || !privateKey) {
    return null
  }

  return {
    projectId,
    clientEmail,
    privateKey: privateKey.replace(/\\n/g, '\n'),
  }
}

export function initFirebase() {
  if (admin.apps.length > 0) {
    db = admin.firestore()
    return admin.apps[0]
  }

  let creds = null
  try {
    creds = parseServiceAccount()
  } catch (err) {
    firebaseState.configured = true
    firebaseState.connected = false
    firebaseState.status = 'config_error'
    firebaseState.lastError = err.message
    console.error('[Firebase] Config error:', err.message)
    return null
  }

  if (!creds) {
    firebaseState.configured = false
    firebaseState.connected = false
    firebaseState.projectId = null
    firebaseState.status = 'not_configured'
    firebaseState.lastError = null
    console.warn('[Firebase] No Firebase credentials configured. Running in local persistent demo mode.')
    return null
  }

  try {
    const app = admin.initializeApp({
      credential: admin.credential.cert(creds),
    })
    db = admin.firestore()
    firebaseState.configured = true
    firebaseState.connected = true
    firebaseState.projectId = creds.projectId
    firebaseState.status = 'connected'
    firebaseState.lastError = null
    console.log(`[Firebase] Connected to Firestore (project: ${creds.projectId}).`)
    return app
  } catch (err) {
    db = null
    firebaseState.configured = true
    firebaseState.connected = false
    firebaseState.projectId = creds.projectId || null
    firebaseState.status = 'init_error'
    firebaseState.lastError = err.message
    console.error('[Firebase] Init failed:', err.message)
    return null
  }
}

export function getDb() {
  return db
}

export function getFirebaseStatus() {
  return { ...firebaseState }
}

export async function checkFirebaseHealth() {
  if (!db) {
    return { ...firebaseState }
  }
  try {
    await db.collection('bills').limit(1).get()
    firebaseState.connected = true
    firebaseState.status = 'connected'
    firebaseState.lastError = null
    return { ...firebaseState }
  } catch (err) {
    firebaseState.connected = false
    firebaseState.status = 'connection_error'
    firebaseState.lastError = err.message
    return { ...firebaseState }
  }
}
