import React from 'react'
import { useLocation } from 'react-router-dom'
import { Menu, Bell, Search, Sun, Moon } from 'lucide-react'
import { useApp } from '../../context/AppContext'

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/voice': 'Voice Assistant',
  '/bills': 'My Bills',
  '/expenses': 'Expenses',
  '/reminders': 'Reminders',
  '/payments': 'Payment History',
  '/settings': 'Settings',
}

export default function TopBar() {
  const { setSidebarOpen, darkMode, toggleDarkMode } = useApp()
  const location = useLocation()
  const title = pageTitles[location.pathname] || 'BolBill'

  return (
    <header className="bg-white border-b border-gray-100 px-4 md:px-6 py-3 flex items-center gap-4">
      <button
        className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-gray-100 text-gray-500"
        onClick={() => setSidebarOpen(true)}
      >
        <Menu className="w-5 h-5" />
      </button>
      <h1 className="text-lg font-semibold text-gray-900 flex-1">{title}</h1>
      <div className="hidden md:flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 w-56">
        <Search className="w-4 h-4 text-gray-400 shrink-0" />
        <input
          type="text"
          placeholder="Search..."
          className="bg-transparent text-sm text-gray-700 placeholder-gray-400 outline-none flex-1 w-full"
        />
      </div>
      <button
        type="button"
        onClick={toggleDarkMode}
        className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
        title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      >
        {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
      </button>
      <button className="relative p-2 rounded-lg hover:bg-gray-100 text-gray-500">
        <Bell className="w-5 h-5" />
        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
      </button>
      <div className="w-8 h-8 bg-brand-600 rounded-full flex items-center justify-center text-white text-sm font-semibold shrink-0">
        R
      </div>
    </header>
  )
}
