import { Router } from 'express'
import { successResponse } from '../utils/response.js'
import { mockMonthlyStats } from '../services/mockData.js'
import { listItems, getItem, getStorageMode } from '../services/dataStore.js'

const router = Router()

const DEFAULT_MONTHLY_BUDGET = 20000

function computeMonthlyExpenses(expenses, bills) {
  const expensesTotal = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
  const paidBillsTotal = bills
    .filter(b => b.status === 'paid')
    .reduce((sum, b) => sum + (Number(b.amount) || 0), 0)
  return expensesTotal + paidBillsTotal
}

router.get('/summary', async (req, res, next) => {
  try {
    const [bills, expenses, reminders, prefs] = await Promise.all([
      listItems('bills'),
      listItems('expenses'),
      listItems('reminders'),
      getItem('preferences', 'default'),
    ])

    const monthlyBudget = Number(prefs?.monthlyBudget) > 0 ? Number(prefs.monthlyBudget) : DEFAULT_MONTHLY_BUDGET
    const totalMonthlyExpenses = computeMonthlyExpenses(expenses, bills)
    const totalBillsAmount = bills.reduce((sum, b) => sum + (Number(b.amount) || 0), 0)
    const pendingBills = bills.filter(b => ['pending', 'upcoming', 'overdue'].includes(b.status)).length
    const paidBills = bills.filter(b => b.status === 'paid').length
    const overdueCount = bills.filter(b => b.status === 'overdue').length
    const upcomingCount = bills.filter(b => b.status === 'upcoming').length
    const activeReminders = reminders.filter(r => !r.done).length

    return successResponse(res, {
      totalMonthlyExpenses,
      totalBillsAmount,
      pendingBills,
      paidBills,
      overdueCount,
      upcomingCount,
      monthlyBudget,
      savedThisMonth: Math.max(0, monthlyBudget - totalMonthlyExpenses),
      activeReminders,
      storageMode: getStorageMode(),
    })
  } catch (err) {
    next(err)
  }
})

router.get('/transactions', async (req, res, next) => {
  try {
    const [bills, expenses] = await Promise.all([
      listItems('bills'),
      listItems('expenses'),
    ])

    const combined = [
      ...expenses.map(e => ({
        id: `exp-${e.id}`,
        description: e.description,
        amount: Number(e.amount) || 0,
        date: e.date,
        category: e.category || 'other',
        paymentMethod: e.paymentMethod || 'UPI',
        type: 'expense',
        status: 'paid',
      })),
      ...bills.map(b => ({
        id: `bill-${b.id}`,
        description: b.name,
        amount: Number(b.amount) || 0,
        date: b.paidAt ? b.paidAt.slice(0, 10) : b.dueDate,
        category: b.category || 'utilities',
        paymentMethod: b.provider || 'Bill',
        type: 'bill',
        status: b.status || 'upcoming',
      })),
    ]

    combined.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))

    return successResponse(res, combined.slice(0, 6))
  } catch (err) {
    next(err)
  }
})

router.get('/monthly-stats', async (req, res, next) => {
  try {
    const [bills, expenses] = await Promise.all([
      listItems('bills'),
      listItems('expenses'),
    ])
    const liveTotal = computeMonthlyExpenses(expenses, bills)
    const stats = mockMonthlyStats.map((entry, idx) =>
      idx === mockMonthlyStats.length - 1 ? { ...entry, amount: liveTotal } : { ...entry }
    )
    return successResponse(res, stats)
  } catch (err) {
    next(err)
  }
})

router.get('/upcoming-reminders', async (req, res, next) => {
  try {
    const reminders = await listItems('reminders')
    const upcoming = reminders
      .filter(r => !r.done)
      .sort((a, b) => String(a.dueDate || '').localeCompare(String(b.dueDate || '')))
      .slice(0, 5)

    return successResponse(res, upcoming)
  } catch (err) {
    next(err)
  }
})

export default router
