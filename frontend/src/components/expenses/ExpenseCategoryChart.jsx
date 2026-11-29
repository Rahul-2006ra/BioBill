import React from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts'
import { formatCurrency } from '../../utils/formatters'

const CATEGORY_COLORS = {
  groceries: '#16a34a',
  fuel: '#ea580c',
  food: '#ca8a04',
  health: '#dc2626',
  transport: '#2563eb',
  utilities: '#4f46e5',
  other: '#6b7280',
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-lg px-3.5 py-2.5 text-xs">
      <p className="font-semibold text-gray-900 capitalize">{item.category}</p>
      <p className="text-brand-600 font-bold mt-0.5">{formatCurrency(item.amount)}</p>
      <p className="text-gray-400">{item.count} {item.count === 1 ? 'expense' : 'expenses'}</p>
    </div>
  )
}

export default function ExpenseCategoryChart({ data = [] }) {
  const chartData = data.map(item => ({
    ...item,
    label: item.category ? item.category.charAt(0).toUpperCase() + item.category.slice(1) : 'Other',
  }))

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-gray-900">Spending by Category</h3>
          <p className="text-xs text-gray-400">Automatically updates as you add, edit, or delete expenses</p>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-sm text-gray-400">
          No expense data to chart yet
        </div>
      ) : (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: '#6b7280' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
                tick={{ fontSize: 11, fill: '#9ca3af' }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f9fafb' }} />
              <Bar dataKey="amount" radius={[8, 8, 0, 0]} maxBarSize={48}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.category}
                    fill={CATEGORY_COLORS[entry.category?.toLowerCase()] || '#4f46e5'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
