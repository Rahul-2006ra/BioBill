import { getStorageMode } from '../services/dataStore.js'

export function successResponse(res, data, message = 'Success', statusCode = 200, meta = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    storageMode: getStorageMode(),
    ...meta,
    data,
  })
}

export function errorResponse(res, message = 'Error', statusCode = 400, details = null) {
  return res.status(statusCode).json({
    success: false,
    storageMode: getStorageMode(),
    error: { message, ...(details && { details }) },
  })
}
