import React from 'react'
import { Mic, MicOff, Loader2 } from 'lucide-react'
import clsx from 'clsx'

export default function MicButton({ isRecording, isProcessing, onClick }) {
  return (
    <div className="relative flex items-center justify-center">
      {/* Pulse rings */}
      {isRecording && (
        <>
          <div className="absolute inset-0 rounded-full bg-brand-400 opacity-20 animate-ping" style={{ animationDuration: '1.5s' }} />
          <div className="absolute inset-[-12px] rounded-full bg-brand-300 opacity-10 animate-ping" style={{ animationDuration: '2s' }} />
          <div className="absolute inset-[-24px] rounded-full bg-brand-200 opacity-5 animate-ping" style={{ animationDuration: '2.5s' }} />
        </>
      )}
      <button
        onClick={onClick}
        disabled={isProcessing}
        className={clsx(
          'relative w-24 h-24 rounded-full flex items-center justify-center transition-all duration-200 shadow-xl focus:outline-none focus:ring-4 focus:ring-offset-4',
          isRecording
            ? 'bg-red-500 hover:bg-red-600 shadow-red-200 focus:ring-red-300 scale-105'
            : isProcessing
            ? 'bg-brand-400 cursor-not-allowed'
            : 'bg-brand-600 hover:bg-brand-700 shadow-brand-200 focus:ring-brand-300 hover:scale-105'
        )}
        aria-label={isRecording ? 'Stop recording' : 'Start voice input'}
      >
        {isProcessing ? (
          <Loader2 className="w-10 h-10 text-white animate-spin" />
        ) : isRecording ? (
          <MicOff className="w-10 h-10 text-white" />
        ) : (
          <Mic className="w-10 h-10 text-white" />
        )}
      </button>
    </div>
  )
}
