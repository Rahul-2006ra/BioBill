import React, { useState, useEffect, useCallback } from 'react'
import {
  Wallet, Clock, CheckCircle2, Mic,
  TrendingDown, Database
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { dashboardApi, remindersApi } from '../services/api'
import { useApp } from '../context/AppContext'
import StatCard from '../components/common/StatCard'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ErrorBanner from '../components/common/ErrorBanner'
import MonthlyChart from '../components/dashboard/MonthlyChart'
import RecentTransactions from '../components/dashboard/RecentTransactions'
import QuickActions from '../components/dashboard/QuickActions'
import UpcomingReminders from '../components/dashboard/UpcomingReminders'
import { formatCurrency } from '../utils/formatters'

const mockSummary = {
  totalMonthlyExpenses: 15840,
  pendingBills: 3,
  paidBills: 1,
  overdueCount: 1,
  upcomingCount: 3,
  monthlyBudget: 20000,
  savedThisMonth: 4160,
}

export default function Dashboard() {
  const { addNotification } = useApp()
  const [summary, setSummary] = useState(mockSummary)
  const [transactions, setTransactions] = useState(undefined)
  const [monthlyStats, setMonthlyStats] = useState(undefined)
  const [upcomingReminders, setUpcomingReminders] = useState([])
  const [storageMode, setStorageMode] = useState(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)

  const loadDashboard = useCallback(async () => {
    setFetchError(null)
    try {
      const [sumRes, txRes, statsRes, remRes] = await Promise.all([
        dashboardApi.getSummary(),
        dashboardApi.getRecentTransactions(),
        dashboardApi.getMonthlyStats(),
        dashboardApi.getUpcomingReminders(),
      ])

      const sumData = sumRes.data?.data
      if (sumData) setSummary(sumData)

      const mode = sumRes.data?.storageMode || sumData?.storageMode || null
      if (mode) setStorageMode(mode)

      if (Array.isArray(txRes.data?.data)) setTransactions(txRes.data.data)
      if (Array.isArray(statsRes.data?.data)) setMonthlyStats(statsRes.data.data)
      if (Array.isArray(remRes.data?.data)) setUpcomingReminders(remRes.data.data)
    } catch (err) {
      setFetchError(err?.message || 'Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const handleToggleReminder = async (id) => {
    try {
      const toggleRes = await remindersApi.toggle(id)
      const [sumRes, remRes] = await Promise.all([
        dashboardApi.getSummary(),
        dashboardApi.getUpcomingReminders(),
      ])
      if (sumRes.data?.data) setSummary(sumRes.data.data)
      if (Array.isArray(remRes.data?.data)) setUpcomingReminders(remRes.data.data)

      const modeSuffix = (toggleRes.data?.storageMode || storageMode) === 'local-mock'
        ? ' (local mock store)'
        : ''
      addNotification({ type: 'success', message: `Reminder updated${modeSuffix}` })
    } catch (err) {
      addNotification({ type: 'error', message: err.message || 'Failed to update reminder' })
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-20">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-bold text-gray-900">Good evening! 👋</h2>
            {storageMode === 'firestore' && (
              <span
                title="Connected to Firebase Firestore"
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200"
              >
                <Database className="w-3 h-3" />
                Firebase Firestore Connected
              </span>
            )}
            {storageMode === 'local-mock' && (
              <span
                title="Changes saved to local JSON (Firestore not configured)"
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200"
              >
                <Database className="w-3 h-3" />
                Local Persistent Demo Mode
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-0.5">Here's your financial overview for November 2026</p>
        </div>
        <Link to="/voice" className="btn-primary self-start sm:self-auto">
          <Mic className="w-4 h-4" />
          Ask BolBill
        </Link>
      </div>

      {fetchError && (
        <ErrorBanner message={fetchError} onRetry={loadDashboard} />
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Monthly Expenses"
          value={formatCurrency(summary.totalMonthlyExpenses)}
          subtitle={`Budget: ${formatCurrency(summary.monthlyBudget)}`}
          icon={Wallet}
          iconColor="text-brand-600"
          iconBg="bg-brand-50"
        />
        <StatCard
          title="Pending Bills"
          value={summary.pendingBills}
          subtitle={`${summary.overdueCount} overdue`}
          icon={Clock}
          iconColor="text-amber-600"
          iconBg="bg-amber-50"
        />
        <StatCard
          title="Paid This Month"
          value={summary.paidBills}
          subtitle="Bills cleared"
          icon={CheckCircle2}
          iconColor="text-green-600"
          iconBg="bg-green-50"
        />
        <StatCard
          title="Saved"
          value={formatCurrency(summary.savedThisMonth)}
          subtitle="Under budget"
          icon={TrendingDown}
          iconColor="text-green-600"
          iconBg="bg-green-50"
        />
      </div>

      {/* Voice CTA Banner */}
      <div className="bg-gradient-to-r from-brand-600 to-violet-600 rounded-2xl p-6 text-white">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold">Try Voice Commands</h3>
            <p className="text-brand-100 text-sm mt-1">
              "Show my pending bills" · "Add electricity bill ₹1850" · "बिल दिखाओ"
            </p>
          </div>
          <Link to="/voice">
            <button className="bg-white text-brand-700 font-semibold text-sm px-5 py-2.5 rounded-xl hover:bg-brand-50 transition-colors flex items-center gap-2 shrink-0">
              <Mic className="w-4 h-4" />
              Open Voice Assistant
            </button>
          </Link>
        </div>
      </div>

      {/* Chart + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <MonthlyChart data={monthlyStats} />
        </div>
        <div>
          <QuickActions />
        </div>
      </div>

      {/* Recent Activity + Upcoming Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentTransactions transactions={transactions} />
        <UpcomingReminders reminders={upcomingReminders} onToggle={handleToggleReminder} />
      </div>
    </div>
  )
}
