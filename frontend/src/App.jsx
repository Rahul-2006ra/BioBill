import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import AppLayout from './components/layout/AppLayout'

// Pages
import Dashboard from './pages/Dashboard'
import VoiceAssistant from './pages/VoiceAssistant'
import MyBills from './pages/MyBills'
import Expenses from './pages/Expenses'
import Reminders from './pages/Reminders'
import PaymentHistory from './pages/PaymentHistory'
import Settings from './pages/Settings'

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="voice" element={<VoiceAssistant />} />
            <Route path="bills" element={<MyBills />} />
            <Route path="expenses" element={<Expenses />} />
            <Route path="reminders" element={<Reminders />} />
            <Route path="payments" element={<PaymentHistory />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}
