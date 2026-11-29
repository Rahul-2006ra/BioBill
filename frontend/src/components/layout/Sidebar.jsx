import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Mic, Receipt, CreditCard, Bell,
  History, Settings, ChevronRight, Globe, X
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import clsx from 'clsx'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/voice', label: 'Voice Assistant', icon: Mic },
  { to: '/bills', label: 'My Bills', icon: Receipt },
  { to: '/expenses', label: 'Expenses', icon: CreditCard },
  { to: '/reminders', label: 'Reminders', icon: Bell },
  { to: '/payments', label: 'Payment History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar() {
  const { sidebarOpen, setSidebarOpen, language } = useApp()

  return (
    <aside
      className={clsx(
        'fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-100 flex flex-col transition-transform duration-300 ease-in-out',
        'lg:relative lg:translate-x-0 lg:flex',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}
    >
      {/* Brand */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
            <Mic className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-base font-bold text-gray-900 leading-none">BolBill</div>
            <div className="text-[10px] text-gray-400 mt-0.5">Your bills, your voice</div>
          </div>
        </div>
        <button
          className="lg:hidden p-1 rounded-lg hover:bg-gray-100 text-gray-400"
          onClick={() => setSidebarOpen(false)}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => clsx(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150',
              isActive
                ? 'bg-brand-50 text-brand-700'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            )}
          >
            {({ isActive }) => (
              <>
                <Icon className={clsx('w-4 h-4 shrink-0', isActive ? 'text-brand-600' : 'text-gray-400')} />
                <span className="flex-1">{label}</span>
                {isActive && <ChevronRight className="w-3 h-3 text-brand-400" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="px-4 py-4 border-t border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-brand-100 rounded-full flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4 text-brand-600" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs text-gray-500">Language</div>
            <div className="text-sm font-medium text-gray-900 capitalize">
              {language === 'hi' ? 'हिन्दी' : language === 'en' ? 'English' : language.toUpperCase()}
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}
