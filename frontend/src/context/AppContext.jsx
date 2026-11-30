import { createContext, useContext, useState, useCallback, useEffect } from 'react'

// ─── Supported Indian languages ───────────────────────────────────────────────
export const SUPPORTED_LANGUAGES = [
  { code: 'hi', name: 'Hindi',    label: 'हिन्दी'   },
  { code: 'en', name: 'English',  label: 'English'  },
  { code: 'ta', name: 'Tamil',    label: 'தமிழ்'    },
  { code: 'te', name: 'Telugu',   label: 'తెలుగు'   },
  { code: 'bn', name: 'Bengali',  label: 'বাংলা'    },
  { code: 'mr', name: 'Marathi',  label: 'मराठी'    },
  { code: 'gu', name: 'Gujarati', label: 'ગુજરાતી'  },
  { code: 'kn', name: 'Kannada',  label: 'ಕನ್ನಡ'   },
]

// ─── Context ─────────────────────────────────────────────────────────────────
const AppContext = createContext(null)

// ─── Provider ────────────────────────────────────────────────────────────────
export function AppProvider({ children }) {
  const [language, setLanguage] = useState('en')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('bolbill_dark_mode') === 'true'
    } catch {
      return false
    }
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    try {
      localStorage.setItem('bolbill_dark_mode', String(darkMode))
    } catch {
      // ignore storage errors
    }
  }, [darkMode])

  const toggleDarkMode = useCallback(() => setDarkMode((v) => !v), [])

  // Add a notification; auto-dismiss after `duration` ms (default 5 s)
  const addNotification = useCallback(
    ({ type = 'info', message, duration = 5000 }) => {
      const id = crypto.randomUUID()
      setNotifications((prev) => [...prev, { id, type, message }])
      if (duration > 0) {
        setTimeout(() => {
          setNotifications((prev) => prev.filter((n) => n.id !== id))
        }, duration)
      }
      return id
    },
    [],
  )

  const removeNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
  }, [])

  const toggleSidebar = useCallback(() => setSidebarOpen((v) => !v), [])

  return (
    <AppContext.Provider
      value={{
        // Language
        language,
        setLanguage,
        supportedLanguages: SUPPORTED_LANGUAGES,
        // Sidebar
        sidebarOpen,
        toggleSidebar,
        setSidebarOpen,
        // Notifications
        notifications,
        addNotification,
        removeNotification,
        // Theme
        darkMode,
        setDarkMode,
        toggleDarkMode,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}
