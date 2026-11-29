import React from 'react'
import { Bot, Sparkles } from 'lucide-react'

export default function AssistantResponse({ response, loading }) {
  if (!response && !loading) return null

  return (
    <div className="w-full max-w-xl rounded-2xl p-4 bg-brand-50 border border-brand-100">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-5 h-5 bg-brand-600 rounded-full flex items-center justify-center">
          <Bot className="w-3 h-3 text-white" />
        </div>
        <span className="text-xs font-medium text-brand-600 uppercase tracking-wide flex items-center gap-1">
          BolBill <Sparkles className="w-3 h-3" />
        </span>
      </div>
      {loading ? (
        <div className="flex gap-1 items-center h-6">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className="w-2 h-2 bg-brand-400 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-brand-900 leading-relaxed">{response}</p>
      )}
    </div>
  )
}
