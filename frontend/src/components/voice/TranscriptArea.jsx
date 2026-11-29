import React from 'react'
import { Mic, X } from 'lucide-react'
import clsx from 'clsx'

export default function TranscriptArea({ transcript, isRecording, onClear }) {
  if (!transcript && !isRecording) return null

  return (
    <div
      className={clsx(
        'w-full rounded-2xl p-4 border transition-all',
        isRecording ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200',
      )}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2">
          <Mic
            className={clsx(
              'w-3.5 h-3.5',
              isRecording ? 'text-red-500 animate-pulse' : 'text-brand-600',
            )}
          />
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            {isRecording ? 'Listening...' : 'Last Transcript'}
          </span>
        </div>

        {transcript && !isRecording && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-800 px-2 py-0.5 rounded-md hover:bg-gray-200/70 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </div>

      <p className={clsx('text-sm sm:text-base font-medium', isRecording ? 'text-red-700' : 'text-gray-900')}>
        {transcript || <span className="text-gray-400 italic">Start speaking...</span>}
      </p>
    </div>
  )
}
