import React, { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { dashboardApi } from '../../services/api'
import { formatCurrency } from '../../utils/formatters'

const mockData = [
  { month: 'Jun', amount: 12400 },
  { month: 'Jul', amount: 14200 },
  { month: 'Aug', amount: 11800 },
  { month: 'Sep', amount: 15100 },
  { month: 'Oct', amount: 13200 },
  { month: 'Nov', amount: 15840 },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-white border border-gray-100 shadow-lg rounded-xl px-4 py-3 text-sm">
        <p className="text-gray-500 mb-1">{label}</p>
        <p className="font-bold text-gray-900">{formatCurrency(payload[0].value)}</p>
      </div>
    )
  }
  return null
}

export default function MonthlyChart({ data: propData }) {
  const [fetchedData, setFetchedData] = useState(mockData)

  useEffect(() => {
    if (propData !== undefined) return
    dashboardApi.getMonthlyStats()
      .then(res => setFetchedData(res.data?.data?.length ? res.data.data : mockData))
      .catch(() => setFetchedData(mockData))
  }, [propData])

  const chartData = propData?.length ? propData : fetchedData

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-base font-semibold text-gray-900">Monthly Spending</h3>
          <p className="text-xs text-gray-400 mt-0.5">Last 6 months</p>
        </div>
      </div>
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} barSize={28} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f3f4f6', radius: 4 }} />
            <Bar dataKey="amount" fill="#6366f1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
