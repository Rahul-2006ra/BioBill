export const mockBills = [
  { id: '1', name: 'Electricity Bill', provider: 'TATA Power', category: 'utilities', amount: 1850, dueDate: '2026-12-05', status: 'pending', recurring: true },
  { id: '2', name: 'Internet - Jio Fiber', provider: 'Jio', category: 'internet', amount: 999, dueDate: '2026-12-10', status: 'upcoming', recurring: true },
  { id: '3', name: 'Mobile Recharge', provider: 'Airtel', category: 'mobile', amount: 349, dueDate: '2026-11-25', status: 'paid', paidAt: '2026-11-24T10:30:00.000Z', recurring: true },
  { id: '4', name: 'DTH Subscription', provider: 'Tata Play', category: 'entertainment', amount: 450, dueDate: '2026-12-18', status: 'upcoming', recurring: true },
  { id: '5', name: 'Cooking Gas', provider: 'Indane', category: 'gas', amount: 925, dueDate: '2026-11-22', status: 'overdue', recurring: false },
  { id: '6', name: 'Water Bill', provider: 'BMC', category: 'water', amount: 320, dueDate: '2026-12-12', status: 'upcoming', recurring: true },
]

export const mockExpenses = [
  { id: '1', description: 'Groceries - Big Bazaar', category: 'groceries', amount: 2340, date: '2026-11-27', paymentMethod: 'UPI' },
  { id: '2', description: 'Petrol - HP Pump', category: 'fuel', amount: 1500, date: '2026-11-24', paymentMethod: 'Cash' },
  { id: '3', description: 'Restaurant - Swiggy', category: 'food', amount: 680, date: '2026-11-20', paymentMethod: 'UPI' },
  { id: '4', description: 'Medical - Apollo Pharmacy', category: 'health', amount: 450, date: '2026-11-16', paymentMethod: 'Card' },
  { id: '5', description: 'Auto & Metro Commute', category: 'transport', amount: 320, date: '2026-11-12', paymentMethod: 'UPI' },
]

export const mockReminders = [
  { id: '1', title: 'Pay Cooking Gas Bill', billId: '5', billName: 'Cooking Gas', dueDate: '2026-11-30', dueTime: '09:00', done: false, priority: 'high' },
  { id: '2', title: 'Pay Electricity Bill', billId: '1', billName: 'Electricity Bill', dueDate: '2026-12-04', dueTime: '10:00', done: false, priority: 'high' },
  { id: '3', title: 'Jio Fiber Renewal', billId: '2', billName: 'Internet - Jio Fiber', dueDate: '2026-12-09', dueTime: '18:00', done: false, priority: 'medium' },
  { id: '4', title: 'Mobile Recharge', billId: '3', billName: 'Mobile Recharge', dueDate: '2026-11-24', dueTime: '09:00', done: true, priority: 'medium' },
]

export const mockPayments = [
  {
    id: '1',
    billId: '3',
    biller: 'Airtel',
    name: 'Mobile Recharge',
    amount: 349,
    paymentDate: '2026-11-24',
    category: 'mobile',
    paymentMethod: 'UPI',
    transactionRef: 'UPI20261124001',
    simulated: false,
  },
  {
    id: '2',
    billId: '1',
    biller: 'TATA Power',
    name: 'Electricity Bill',
    amount: 1720,
    paymentDate: '2026-10-15',
    category: 'utilities',
    paymentMethod: 'NetBanking',
    transactionRef: 'NB20261015002',
    simulated: false,
  },
  {
    id: '3',
    billId: '2',
    biller: 'Jio',
    name: 'Internet - Jio Fiber',
    amount: 999,
    paymentDate: '2026-10-10',
    category: 'internet',
    paymentMethod: 'UPI',
    transactionRef: 'UPI20261010003',
    simulated: false,
  },
]

export const mockPreferences = [
  {
    id: 'default',
    language: 'en',
    notificationsEnabled: true,
    monthlyBudget: 20000,
    currency: 'INR',
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
]

export const mockMonthlyStats = [
  { month: 'Jun', amount: 12400 },
  { month: 'Jul', amount: 14200 },
  { month: 'Aug', amount: 11800 },
  { month: 'Sep', amount: 15100 },
  { month: 'Oct', amount: 13200 },
  { month: 'Nov', amount: 5639 },
]
