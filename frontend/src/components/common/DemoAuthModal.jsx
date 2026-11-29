import React, { useState, useEffect } from 'react'
import { Lock, ShieldCheck } from 'lucide-react'
import Modal from './Modal'
import { setDemoBasicAuth, clearDemoBasicAuth, systemApi } from '../../services/api'

export default function DemoAuthModal() {
  const [isOpen, setIsOpen] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const handler = () => setIsOpen(true)
    window.addEventListener('bolbill:auth-required', handler)
    return () => window.removeEventListener('bolbill:auth-required', handler)
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!username.trim() || !password) {
      setError('Please enter both username and password.')
      return
    }

    setSubmitting(true)
    setError('')
    setDemoBasicAuth(username.trim(), password)
    try {
      await systemApi.getHealth()
      setIsOpen(false)
      setPassword('')
      window.location.reload()
    } catch (err) {
      clearDemoBasicAuth()
      setError(err.message || 'Invalid demo credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !submitting && setIsOpen(false)}
      title="Restricted Demo Access"
      subtitle="Enter your BolBill demo credentials to connect to the backend"
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 p-3 rounded-lg bg-brand-50 border border-brand-100 text-xs text-brand-800">
          <ShieldCheck className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
          <span>
            Credentials are stored only in this browser tab&apos;s session and verified directly by the backend.
          </span>
        </div>

        {error && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Demo Username</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="DEMO_ACCESS_USER"
            className="input-field"
            autoComplete="username"
            disabled={submitting}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Demo Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="input-field"
            autoComplete="current-password"
            disabled={submitting}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full justify-center"
          >
            <Lock className="w-4 h-4" />
            {submitting ? 'Verifying...' : 'Unlock Demo'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
