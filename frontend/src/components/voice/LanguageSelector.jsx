import React from 'react'
import { Globe } from 'lucide-react'
import { useApp, SUPPORTED_LANGUAGES } from '../../context/AppContext'

export default function LanguageSelector() {
  const { language, setLanguage } = useApp()

  return (
    <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-sm">
      <Globe className="w-4 h-4 text-brand-600 shrink-0" />
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        aria-label="Select voice assistant language"
        className="text-sm font-medium text-gray-700 bg-transparent outline-none cursor-pointer"
      >
        {SUPPORTED_LANGUAGES.map((lang) => {
          const displayName = lang.code === 'en' ? 'English (India)' : `${lang.name} · ${lang.label}`
          return (
            <option key={lang.code} value={lang.code}>
              {displayName}
            </option>
          )
        })}
      </select>
    </div>
  )
}
