import React, { useState, useEffect, useCallback } from 'react'
import { Globe, Bell, Shield, Moon, Wallet, Database, Loader2, Save, CheckCircle2, AlertCircle } from 'lucide-react'
import { useApp, SUPPORTED_LANGUAGES } from '../context/AppContext'
import { preferencesApi, systemApi } from '../services/api'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ErrorBanner from '../components/common/ErrorBanner'
import clsx from 'clsx'

function SettingSection({ title, children }) {
  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-3 border-b border-gray-50 bg-gray-50/50">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{title}</h3>
      </div>
      <div className="divide-y divide-gray-50">{children}</div>
    </div>
  )
}

function SettingRow({ icon: Icon, title, description, children, iconColor = 'text-brand-600', iconBg = 'bg-brand-50' }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <div className="flex items-center gap-4 min-w-0">
        <div className={clsx('w-9 h-9 rounded-xl flex items-center justify-center shrink-0', iconBg)}>
          <Icon className={clsx('w-4 h-4', iconColor)} />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-900">{title}</p>
          {description && <p className="text-xs text-gray-400 mt-0.5">{description}</p>}
        </div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

export default function Settings() {
  const { language, setLanguage, addNotification, darkMode, toggleDarkMode } = useApp()
  const [notificationsEnabled, setNotificationsEnabled] = useState(true)
  const [monthlyBudget, setMonthlyBudget] = useState('20000')
  const [budgetError, setBudgetError] = useState('')
  const [storageMode, setStorageMode] = useState('local-mock')
  const [firebaseStatus, setFirebaseStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [saving, setSaving] = useState(false)

  const currentLanguageCode = typeof language === 'string' ? language : (language?.code || 'en')

  const loadSettings = useCallback(async () => {
    setLoading(true)
    setFetchError('')
    try {
      const [prefRes, healthRes] = await Promise.allSettled([
        preferencesApi.get(),
        systemApi.getHealth(),
      ])

      if (prefRes.status === 'fulfilled') {
        const prefs = prefRes.value?.data?.data
        if (prefs) {
          if (prefs.language) setLanguage?.(prefs.language)
          if (typeof prefs.notificationsEnabled === 'boolean') {
            setNotificationsEnabled(prefs.notificationsEnabled)
          }
          if (prefs.monthlyBudget != null) {
            setMonthlyBudget(String(prefs.monthlyBudget))
          }
        }
        if (prefRes.value?.data?.storageMode) {
          setStorageMode(prefRes.value.data.storageMode)
        }
      }

      if (healthRes.status === 'fulfilled') {
        const healthData = healthRes.value?.data
        const mode = healthData?.storageMode || healthData?.data?.storageMode
        if (mode) setStorageMode(mode)
        if (healthData?.firebase) setFirebaseStatus(healthData.firebase)
      }

      if (prefRes.status === 'rejected' && healthRes.status === 'rejected') {
        const errMsg = prefRes.reason?.message || healthRes.reason?.message
        setFetchError(
          errMsg
            ? `Unable to load settings from server (${errMsg}).`
            : 'Unable to connect to the server to load settings.'
        )
      } else if (prefRes.status === 'rejected') {
        setFetchError(
          prefRes.reason?.message
            ? `Unable to load saved preferences (${prefRes.reason.message}).`
            : 'Unable to load saved preferences from server.'
        )
      }
    } finally {
      setLoading(false)
    }
  }, [setLanguage])

  useEffect(() => {
    loadSettings()
  }, [loadSettings])

  const handleSavePreferences = async (e) => {
    e?.preventDefault()
    if (saving) return

    const budgetNum = Number(monthlyBudget)
    if (!monthlyBudget || !Number.isFinite(budgetNum) || budgetNum <= 0) {
      setBudgetError('Enter a valid monthly budget greater than ₹0')
      return
    }
    setBudgetError('')

    setSaving(true)
    try {
      const res = await preferencesApi.update({
        language: currentLanguageCode,
        notificationsEnabled,
        monthlyBudget: budgetNum,
      })
      const mode = res?.data?.storageMode || storageMode
      setStorageMode(mode)
      addNotification({
        type: 'success',
        message: `Preferences saved${mode === 'local-mock' ? ' (Local Persistent Demo Mode)' : ''}`,
      })
    } catch (err) {
      addNotification({
        type: 'error',
        message: err.message || 'Failed to save preferences',
      })
    } finally {
      setSaving(false)
    }
  }

  const isFirestore = storageMode === 'firestore'

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
          <p className="text-sm text-gray-500 mt-0.5">Manage your preferences, budget, and storage status</p>
        </div>
        <button
          type="button"
          onClick={handleSavePreferences}
          disabled={saving || loading}
          className="btn-primary self-start"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </div>

      {fetchError && <ErrorBanner message={fetchError} onRetry={loadSettings} />}

      {loading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" />
        </div>
      ) : (
        <form onSubmit={handleSavePreferences} className="space-y-6">
          <SettingSection title="Language & Region">
            <SettingRow icon={Globe} title="App Language" description="Choose your preferred language for BolBill">
              <select
                value={currentLanguageCode}
                onChange={e => setLanguage?.(e.target.value)}
                className="text-sm bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-brand-500"
              >
                {SUPPORTED_LANGUAGES.map(l => (
                  <option key={l.code} value={l.code}>{l.name} · {l.label || l.nativeName}</option>
                ))}
              </select>
            </SettingRow>
          </SettingSection>

          <SettingSection title="Budget & Notifications">
            <SettingRow
              icon={Wallet}
              title="Monthly Budget (₹)"
              description="Used to track savings on your Dashboard"
              iconColor="text-emerald-600"
              iconBg="bg-emerald-50"
            >
              <div className="text-right">
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={monthlyBudget}
                  onChange={e => { setMonthlyBudget(e.target.value); setBudgetError('') }}
                  className="w-32 text-right text-sm bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-brand-500"
                  aria-label="Monthly Budget"
                />
                {budgetError && <p className="text-[11px] text-red-600 mt-1">{budgetError}</p>}
              </div>
            </SettingRow>

            <SettingRow
              icon={Bell}
              title="Bill Reminders"
              description="Get notified before bills are due"
              iconColor="text-amber-600"
              iconBg="bg-amber-50"
            >
              <button
                type="button"
                onClick={() => setNotificationsEnabled(prev => !prev)}
                className={clsx(
                  'w-11 h-6 rounded-full transition-colors relative',
                  notificationsEnabled ? 'bg-brand-600' : 'bg-gray-200'
                )}
                aria-label="Toggle bill reminders"
              >
                <span
                  className={clsx(
                    'absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform',
                    notificationsEnabled ? 'left-5' : 'left-0.5'
                  )}
                />
              </button>
            </SettingRow>
          </SettingSection>

          <SettingSection title="Storage & Database">
            <SettingRow
              icon={Database}
              title="Persistence Backend"
              description={
                isFirestore
                  ? `Connected to Firebase Firestore${firebaseStatus?.projectId ? ` (${firebaseStatus.projectId})` : ''}`
                  : 'Saving data locally in backend/src/data/store.json'
              }
              iconColor={isFirestore ? 'text-green-600' : 'text-amber-600'}
              iconBg={isFirestore ? 'bg-green-50' : 'bg-amber-50'}
            >
              <span
                className={clsx(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium',
                  isFirestore
                    ? 'bg-green-50 text-green-700 border border-green-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                )}
              >
                {isFirestore ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5" />
                )}
                {isFirestore ? 'Firebase Firestore Connected' : 'Local Persistent Demo Mode'}
              </span>
            </SettingRow>
          </SettingSection>

          <SettingSection title="Appearance">
            <SettingRow
              icon={Moon}
              title="Dark Mode"
              description="Switch between light and dark theme"
              iconColor="text-violet-600"
              iconBg="bg-violet-50"
            >
              <button
                type="button"
                onClick={toggleDarkMode}
                className={clsx(
                  'w-11 h-6 rounded-full transition-colors relative',
                  darkMode ? 'bg-brand-600' : 'bg-gray-200'
                )}
                aria-label="Toggle dark mode"
              >
                <span
                  className={clsx(
                    'absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform',
                    darkMode ? 'left-5' : 'left-0.5'
                  )}
                />
              </button>
            </SettingRow>
          </SettingSection>

          <SettingSection title="Data & Privacy">
            <SettingRow
              icon={Shield}
              title="Simulated Payments Only"
              description="No real money or bank transfers are executed in BolBill demo flows"
              iconColor="text-green-600"
              iconBg="bg-green-50"
            >
              <span className="badge badge-green text-xs">Safe Mode</span>
            </SettingRow>
          </SettingSection>
        </form>
      )}

      <div className="text-center py-4">
        <p className="text-xs text-gray-400">BolBill v0.1.0 · Built for Bharat 🇮🇳</p>
      </div>
    </div>
  )
}
