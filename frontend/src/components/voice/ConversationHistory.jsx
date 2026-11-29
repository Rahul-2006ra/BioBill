import React, { useEffect, useRef } from 'react'
import { Bot, User, Volume2, Square, Sparkles } from 'lucide-react'
import clsx from 'clsx'

export default function ConversationHistory({
  messages,
  isProcessing,
  isSpeaking,
  speakingMessageId,
  onReplay,
  onStopSpeaking,
  onSelectSuggestion,
}) {
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages.length, isProcessing])

  if (messages.length === 0 && !isProcessing) {
    return (
      <div className="w-full rounded-2xl border border-dashed border-brand-200 bg-brand-50/40 p-6 text-center">
        <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center mx-auto mb-2.5">
          <Bot className="w-5 h-5" />
        </div>
        <p className="text-sm font-medium text-gray-800">Start a conversation with BolBill</p>
        <p className="text-xs text-gray-500 mt-1">
          Ask about pending bills, monthly expenses, reminders, or pay a bill in English, Hindi, or Hinglish.
        </p>
      </div>
    )
  }

  return (
    <div className="w-full rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      <div className="max-h-[400px] overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user'
          const isThisSpeaking = isSpeaking && speakingMessageId === msg.id

          return (
            <div
              key={msg.id}
              className={clsx('flex gap-3', isUser ? 'justify-end' : 'justify-start')}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div className={clsx('max-w-[85%] sm:max-w-[78%] space-y-2', isUser && 'items-end flex flex-col')}>
                <div
                  className={clsx(
                    'rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm',
                    isUser
                      ? 'bg-brand-600 text-white rounded-br-sm'
                      : 'bg-brand-50/80 border border-brand-100 text-gray-900 rounded-bl-sm',
                  )}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>

                  {!isUser && (
                    <div className="mt-2.5 pt-2 border-t border-brand-100/80 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {msg.intent && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-white text-brand-700 border border-brand-200">
                            {msg.intent.replace(/_/g, ' ')}
                          </span>
                        )}
                        {msg.aiMode && (
                          <span
                            title={
                              msg.aiMode === 'gemini'
                                ? `Powered by ${msg.aiModel || 'Gemini AI'}`
                                : msg.fallbackReason || 'Deterministic local intent parser'
                            }
                            className={clsx(
                              'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium',
                              msg.aiMode === 'gemini'
                                ? 'bg-violet-100 text-violet-700'
                                : 'bg-amber-100 text-amber-800',
                            )}
                          >
                            <Sparkles className="w-2.5 h-2.5" />
                            {msg.aiMode === 'gemini'
                              ? `Gemini (${msg.aiModel || 'AI'})`
                              : 'Local Fallback'}
                          </span>
                        )}
                        {msg.timestamp && (
                          <span className="text-[11px] text-gray-400 ml-1">
                            {msg.timestamp}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {isThisSpeaking ? (
                          <button
                            type="button"
                            onClick={onStopSpeaking}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
                            title="Stop speaking"
                          >
                            <Square className="w-3 h-3 fill-current" />
                            Stop
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onReplay(msg)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-brand-700 hover:bg-brand-100 transition-colors"
                            title="Replay voice response"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            Replay
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {!isUser && msg.followUpSuggestions?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {msg.followUpSuggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onSelectSuggestion(suggestion)}
                        className="px-2.5 py-1 rounded-full text-xs font-medium bg-white border border-brand-200 text-brand-700 hover:bg-brand-50 hover:border-brand-300 transition-colors"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          )
        })}

        {isProcessing && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="rounded-2xl rounded-bl-sm px-4 py-3 bg-brand-50/80 border border-brand-100">
              <div className="flex gap-1.5 items-center h-5">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-2 h-2 bg-brand-400 rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  )
}
