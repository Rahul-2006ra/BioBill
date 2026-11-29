import crypto from 'node:crypto'

function safeEqual(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest()
  const hashB = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(hashA, hashB)
}

export function basicAuth(req, res, next) {
  if (req.path === '/health' || req.method === 'OPTIONS') {
    return next()
  }

  const expectedUser = process.env.DEMO_ACCESS_USER
  const expectedPass = process.env.DEMO_ACCESS_PASSWORD
  const hasCredentials = Boolean(expectedUser && expectedPass)

  if (process.env.NODE_ENV === 'production' && !hasCredentials) {
    return res.status(503).json({
      success: false,
      error: { message: 'Demo access credentials are not configured on the server.' },
    })
  }

  if (!hasCredentials) {
    return next()
  }

  const authHeader = req.headers.authorization || ''
  if (!authHeader.startsWith('Basic ')) {
    res.setHeader('WWW-Authenticate', 'Basic realm="BolBill Restricted Demo"')
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication required.' },
    })
  }

  const encoded = authHeader.slice(6).trim()
  let decoded = ''
  try {
    decoded = Buffer.from(encoded, 'base64').toString('utf8')
  } catch {
    res.setHeader('WWW-Authenticate', 'Basic realm="BolBill Restricted Demo"')
    return res.status(401).json({
      success: false,
      error: { message: 'Invalid authorization header.' },
    })
  }

  const colonIdx = decoded.indexOf(':')
  if (colonIdx === -1) {
    res.setHeader('WWW-Authenticate', 'Basic realm="BolBill Restricted Demo"')
    return res.status(401).json({
      success: false,
      error: { message: 'Invalid credentials format.' },
    })
  }

  const suppliedUser = decoded.slice(0, colonIdx)
  const suppliedPass = decoded.slice(colonIdx + 1)

  if (!safeEqual(suppliedUser, expectedUser) || !safeEqual(suppliedPass, expectedPass)) {
    res.setHeader('WWW-Authenticate', 'Basic realm="BolBill Restricted Demo"')
    return res.status(401).json({
      success: false,
      error: { message: 'Invalid username or password.' },
    })
  }

  return next()
}
