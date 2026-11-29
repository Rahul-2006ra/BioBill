import React from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import { useApp } from '../../context/AppContext'
import NotificationToast from '../common/NotificationToast'
import DemoAuthModal from '../common/DemoAuthModal'

export default function AppLayout() {
  const { sidebarOpen, setSidebarOpen } = useApp()

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
      <NotificationToast />
      <DemoAuthModal />
    </div>
  )
}
