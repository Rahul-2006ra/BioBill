import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Send,
  Volume2,
  VolumeX,
  Square,
  Trash2,
  AlertCircle,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import clsx from 'clsx'
import MicButton from '../components/voice/MicButton'
import LanguageSelector from '../components/voice/LanguageSelector'
import TranscriptArea from '../components/voice/TranscriptArea'
import ConversationHistory from '../components/voice/ConversationHistory'
import SuggestedCommands from '../components/voice/SuggestedCommands'
import { useSpeechSynthesis } from '../components/voice/useSpeechSynthesis'
import UpiPaymentModal from '../components/payments/UpiPaymentModal'
import { voiceApi } from '../services/api'
import { useApp, SUPPORTED_LANGUAGES } from '../context/AppContext'
import { formatCurrency } from '../utils/formatters'

const SPEECH_CODE_MAP = {
  hi: 'hi-IN',
  en: 'en-IN',
  kn: 'kn-IN',
  ta: 'ta-IN',
  mr: 'mr-IN',
  te: 'te-IN',
  bn: 'bn-IN',
  gu: 'gu-IN',
}

function getSpeechCode(langCode) {
  return SPEECH_CODE_MAP[langCode] || 'en-IN'
}

function getTimeLabel() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function VoiceAssistant() {
  const { language, addNotification } = useApp()

  const [isRecording, setIsRecording] = useState(false)
  const [recordingMode, setRecordingMode] = useState('speech')
  const [isProcessing, setIsProcessing] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [manualInput, setManualInput] = useState('')
  const [messages, setMessages] = useState([])
  const [voiceError, setVoiceError] = useState(null)
  const [speakingMessageId, setSpeakingMessageId] = useState(null)
  const [pendingPayment, setPendingPayment] = useState(null)
  const [aiHealth, setAiHealth] = useState(null)

  const recognitionRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const mediaStreamRef = useRef(null)
  const audioChunksRef = useRef([])
  const useAudioFallbackRef = useRef(false)
  const transcriptRef = useRef('')
  const confidenceRef = useRef(null)
  const hadRecognitionErrorRef = useRef(false)
  const lastSpokenMessageIdRef = useRef(null)

  const speechCode = getSpeechCode(language)
  const selectedLangMeta = SUPPORTED_LANGUAGES.find((l) => l.code === language)
  const selectedLangName =
    language === 'en' ? 'English (India)' : selectedLangMeta?.name || language

  const isSpeechRecognitionSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)

  const {
    isSupported: isTtsSupported,
    isSpeaking,
    autoSpeak,
    toggleAutoSpeak,
    voiceAvailability,
    speak,
    stop: stopSpeaking,
  } = useSpeechSynthesis(speechCode)

  // Check Gemini / AI engine health on mount
  useEffect(() => {
    let mounted = true
    voiceApi
      .getHealth()
      .then((res) => {
        if (!mounted) return
        const data = res.data?.data || res.data || {}
        setAiHealth({
          configured: Boolean(data.configured),
          connected: Boolean(data.connected),
          model: data.model || null,
          status: data.status || 'unknown',
          lastError: data.lastError || null,
        })
      })
      .catch(() => {
        if (!mounted) return
        setAiHealth({
          configured: false,
          connected: false,
          model: null,
          status: 'unreachable',
          lastError: 'Voice health endpoint unreachable',
        })
      })
    return () => {
      mounted = false
    }
  }, [])

  // Cleanup active recognition and microphone streams on unmount
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort?.()
      } catch {
        // ignore abort errors on unmount
      }
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop()
        }
      } catch {
        // ignore recorder stop errors on unmount
      }
      const tracks = mediaStreamRef.current?.getTracks() || []
      tracks.forEach((t) => t.stop())
    }
  }, [])

  // Auto-speak newest assistant message once
  useEffect(() => {
    if (!autoSpeak || !isTtsSupported || messages.length === 0) return
    const latest = messages[messages.length - 1]
    if (latest.role !== 'assistant') return
    if (lastSpokenMessageIdRef.current === latest.id) return

    lastSpokenMessageIdRef.current = latest.id
    setSpeakingMessageId(latest.id)
    speak(latest.text, getSpeechCode(latest.language || language))
  }, [messages, autoSpeak, isTtsSupported, speak, language])

  // Reset speakingMessageId when TTS stops
  useEffect(() => {
    if (!isSpeaking) {
      setSpeakingMessageId(null)
    }
  }, [isSpeaking])

  const appendMessage = useCallback((msg) => {
    const entry = {
      id: crypto.randomUUID(),
      timestamp: getTimeLabel(),
      ...msg,
    }
    setMessages((prev) => [...prev, entry])
    return entry
  }, [])

  const handleSubmit = useCallback(
    async (rawText) => {
      const text = rawText?.trim()
      if (!text || isProcessing) return

      setVoiceError(null)
      stopSpeaking()

      appendMessage({
        role: 'user',
        text,
        language,
      })

      setIsProcessing(true)
      try {
        const historyPayload = messages.slice(-8).map((m) => ({
          role: m.role,
          text: m.text,
          intent: m.intent || null,
        }))

        const res = await voiceApi.processCommand({
          transcript: text,
          language,
          conversationHistory: historyPayload,
        })

        const payload = res.data?.data || {}
        applyAssistantPayload(payload)
      } catch (err) {
        const fallbackMsg =
          err?.message ||
          "I couldn't connect to the server. Please check your connection and try again."
        appendMessage({
          role: 'assistant',
          text: fallbackMsg,
          language,
          intent: 'error',
        })
        addNotification({ type: 'error', message: fallbackMsg })
      } finally {
        setIsProcessing(false)
      }
    },
    [isProcessing, stopSpeaking, appendMessage, language, messages, addNotification],
  )

  const applyAssistantPayload = useCallback(
    (payload) => {
      const assistantText =
        payload.response || 'Got it! I have processed your request.'

      if (payload.aiMode === 'gemini') {
        setAiHealth((prev) => ({
          ...prev,
          configured: true,
          connected: true,
          model: payload.aiModel || prev?.model || 'gemini-3.1-flash-lite',
          status: 'connected',
          lastError: null,
        }))
      } else if (payload.aiMode === 'local-parser') {
        setAiHealth((prev) => ({
          ...prev,
          connected: false,
          status: payload.fallbackReason || prev?.status || 'fallback',
          lastError: payload.fallbackReason || prev?.lastError || null,
        }))
      }

      appendMessage({
        role: 'assistant',
        text: assistantText,
        language: payload.language || language,
        intent: payload.intent,
        aiMode: payload.aiMode,
        aiModel: payload.aiModel || null,
        fallbackReason: payload.fallbackReason || null,
        needsClarification: Boolean(payload.needsClarification),
        followUpSuggestions: payload.followUpSuggestions || [],
        proposedAction: payload.proposedAction || null,
      })

      if (payload.proposedAction?.type === 'confirm_payment') {
        setPendingPayment(payload.proposedAction)
      }
    },
    [appendMessage, language],
  )

  const submitAudioBlob = useCallback(
    async (blob, mimeType) => {
      if (!blob || blob.size < 500) {
        setVoiceError({
          code: 'empty-speech',
          message: 'No speech was detected. Please tap Retry and speak clearly.',
        })
        return
      }

      setIsProcessing(true)
      setVoiceError(null)
      try {
        const audioBase64 = await new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onloadend = () => {
            const res = String(reader.result || '')
            const idx = res.indexOf(',')
            resolve(idx >= 0 ? res.slice(idx + 1) : res)
          }
          reader.onerror = () => reject(new Error('Could not read recorded audio'))
          reader.readAsDataURL(blob)
        })

        const historyPayload = messages.slice(-8).map((m) => ({
          role: m.role,
          text: m.text,
          intent: m.intent || null,
        }))

        const res = await voiceApi.transcribe({
          audioBase64,
          mimeType,
          language,
          conversationHistory: historyPayload,
        })

        const payload = res.data?.data || {}
        const spokenText = (payload.transcript || '').trim()
        if (!spokenText) {
          setVoiceError({
            code: 'empty-speech',
            message: 'Could not hear any words clearly. Please speak again or type below.',
          })
          return
        }

        setTranscript(spokenText)
        appendMessage({
          role: 'user',
          text: spokenText,
          language,
        })
        applyAssistantPayload(payload)
      } catch (err) {
        const msg = err?.message || 'Could not process audio recording. Please type your command below.'
        setVoiceError({ code: 'audio-transcribe-failed', message: msg })
        addNotification({ type: 'error', message: msg })
      } finally {
        setIsProcessing(false)
      }
    },
    [messages, language, appendMessage, applyAssistantPayload, addNotification],
  )

  const startAudioRecorder = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceError({
        code: 'unsupported',
        message: 'Direct microphone recording is not supported in this browser — please type your command below.',
      })
      return
    }

    stopSpeaking()
    setVoiceError(null)
    setTranscript('')
    audioChunksRef.current = []

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaStreamRef.current = stream
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : ''

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream)

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data)
        }
      }

      recorder.onstop = () => {
        setIsRecording(false)
        const tracks = mediaStreamRef.current?.getTracks() || []
        tracks.forEach((t) => t.stop())
        mediaStreamRef.current = null

        const mime = recorder.mimeType || 'audio/webm'
        const blob = new Blob(audioChunksRef.current, { type: mime })
        audioChunksRef.current = []
        submitAudioBlob(blob, mime)
      }

      mediaRecorderRef.current = recorder
      setRecordingMode('audio')
      recorder.start()
      setIsRecording(true)
    } catch (err) {
      setIsRecording(false)
      const isDenied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError'
      setVoiceError({
        code: isDenied ? 'not-allowed' : 'audio-capture',
        message: isDenied
          ? 'Microphone permission was denied. Allow microphone access in your browser settings and click Retry.'
          : 'Could not access microphone. Check your audio device or use the text input below.',
      })
    }
  }, [stopSpeaking, submitAudioBlob])

  const startRecording = useCallback(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition || useAudioFallbackRef.current) {
      startAudioRecorder()
      return
    }

    stopSpeaking()
    setVoiceError(null)
    setRecordingMode('speech')
    transcriptRef.current = ''
    confidenceRef.current = null
    hadRecognitionErrorRef.current = false
    setTranscript('')

    const recognition = new SpeechRecognition()
    recognition.lang = speechCode
    recognition.interimResults = true
    recognition.continuous = false
    recognition.maxAlternatives = 1

    recognition.onresult = (event) => {
      const results = Array.from(event.results)
      const combined = results.map((r) => r[0].transcript).join('')
      transcriptRef.current = combined
      setTranscript(combined)

      const finalConfidences = results
        .filter((r) => r.isFinal && typeof r[0]?.confidence === 'number')
        .map((r) => r[0].confidence)
      if (finalConfidences.length > 0) {
        confidenceRef.current =
          finalConfidences.reduce((sum, c) => sum + c, 0) / finalConfidences.length
      }
    }

    recognition.onend = () => {
      setIsRecording(false)
      if (hadRecognitionErrorRef.current) return

      const finalTranscript = transcriptRef.current.trim()
      const confidence = confidenceRef.current

      if (!finalTranscript) {
        setVoiceError({
          code: 'empty-speech',
          message:
            'No speech was detected. Please repeat clearly or use the text input below.',
        })
        return
      }

      if (typeof confidence === 'number' && confidence > 0 && confidence < 0.35) {
        setVoiceError({
          code: 'low-confidence',
          message:
            'Speech recognition confidence was low. Please repeat clearly or edit/type your request below.',
        })
        return
      }

      handleSubmit(finalTranscript)
    }

    recognition.onerror = (event) => {
      hadRecognitionErrorRef.current = true
      setIsRecording(false)
      const code = event.error || 'unknown'
      if (code === 'network') {
        useAudioFallbackRef.current = true
        addNotification({
          type: 'info',
          message: 'Browser speech service unavailable — switched to direct Gemini audio recording.',
        })
        startAudioRecorder()
        return
      }

      let message = `Voice recognition error (${code}). Please try again.`
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        message =
          'Microphone permission was denied. Allow microphone access in your browser settings and click Retry.'
      } else if (code === 'no-speech') {
        message = 'No speech was detected. Tap Retry and speak clearly into your microphone.'
      } else if (code === 'audio-capture') {
        message = 'No microphone was found. Check your audio input device or use text input below.'
      }
      setVoiceError({ code, message })
    }

    recognitionRef.current = recognition
    try {
      recognition.start()
      setIsRecording(true)
    } catch {
      setIsRecording(false)
      setVoiceError({
        code: 'start-failed',
        message: 'Could not start microphone. Please retry or use the text input below.',
      })
    }
  }, [speechCode, stopSpeaking, handleSubmit, startAudioRecorder, addNotification])

  const stopRecording = useCallback(() => {
    if (recordingMode === 'audio') {
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop()
        }
      } catch {
        // ignore if already stopped
      }
      setIsRecording(false)
      return
    }

    try {
      recognitionRef.current?.stop()
    } catch {
      // ignore if already stopped
    }
    setIsRecording(false)
  }, [recordingMode])

  const handleMicClick = () => {
    if (isRecording) {
      stopRecording()
    } else {
      startRecording()
    }
  }

  const handleManualSubmit = (e) => {
    e.preventDefault()
    if (!manualInput.trim() || isProcessing) return
    const text = manualInput.trim()
    setTranscript(text)
    transcriptRef.current = text
    setManualInput('')
    handleSubmit(text)
  }

  const handleSuggestionSelect = (text) => {
    if (isProcessing) return
    setTranscript(text)
    transcriptRef.current = text
    handleSubmit(text)
  }

  const handleClearTranscript = () => {
    setTranscript('')
    transcriptRef.current = ''
  }

  const handleClearConversation = () => {
    stopSpeaking()
    setMessages([])
    handleClearTranscript()
    setVoiceError(null)
    lastSpokenMessageIdRef.current = null
  }

  const handleReplayMessage = (msg) => {
    if (!isTtsSupported) return
    setSpeakingMessageId(msg.id)
    speak(msg.text, getSpeechCode(msg.language || language))
  }

  const handlePaymentSuccess = ({ payment, storageMode }) => {
    const billName =
      payment?.name ||
      pendingPayment?.billName ||
      pendingPayment?.biller ||
      'Bill'
    const amount = payment?.amount ?? pendingPayment?.amount ?? 0
    const txRef = payment?.transactionRef || 'SIM-CONFIRMED'
    const isMock = storageMode === 'local-mock'

    const confirmText = `Simulated payment of ${formatCurrency(amount)} for ${billName} succeeded! Reference: ${txRef}.${isMock ? ' (Saved to local mock store)' : ''}`

    appendMessage({
      role: 'assistant',
      text: confirmText,
      language,
      intent: 'payment_confirmed',
      aiMode: 'local-parser',
    })

    addNotification({
      type: 'success',
      message: `Paid ${billName} (${formatCurrency(amount)}) — Ref: ${txRef}`,
    })
  }

  const handleCancelPayment = () => {
    setPendingPayment(null)
    appendMessage({
      role: 'assistant',
      text: 'Payment cancelled. No changes were made.',
      language,
      intent: 'payment_cancel',
      aiMode: 'local-parser',
    })
  }

  const statusLabel = isRecording
    ? 'Listening...'
    : isProcessing
    ? 'Processing...'
    : isSpeaking
    ? 'Speaking...'
    : 'Tap to speak'

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      {/* Header & Top Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Voice Assistant</h2>
            {aiHealth && (
              <span
                title={
                  aiHealth.connected
                    ? `Live Gemini AI (${aiHealth.model})`
                    : `${aiHealth.status || 'fallback'}${aiHealth.lastError ? `: ${aiHealth.lastError}` : ''}`
                }
                className={clsx(
                  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border',
                  aiHealth.connected
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-amber-50 border-amber-200 text-amber-800',
                )}
              >
                <Sparkles className="w-3 h-3" />
                {aiHealth.connected
                  ? `Gemini AI Connected (${aiHealth.model})`
                  : 'Local Fallback Mode'}
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-0.5">
            Speak or type in English, Hindi, Hinglish, and 6 more Indian languages.
          </p>
          {aiHealth && !aiHealth.connected && (aiHealth.lastError || aiHealth.status) && (
            <p className="text-xs text-amber-700 mt-1">
              Fallback reason: {aiHealth.lastError || aiHealth.status}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <LanguageSelector />

          {isTtsSupported && (
            <button
              type="button"
              onClick={toggleAutoSpeak}
              className={clsx(
                'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors shadow-sm',
                autoSpeak
                  ? 'bg-brand-50 border-brand-200 text-brand-700 hover:bg-brand-100'
                  : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50',
              )}
              title={autoSpeak ? 'Mute auto-speak' : 'Enable auto-speak'}
            >
              {autoSpeak ? (
                <Volume2 className="w-4 h-4 text-brand-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-gray-400" />
              )}
              <span className="hidden sm:inline">{autoSpeak ? 'Auto-speak On' : 'Muted'}</span>
            </button>
          )}

          {isSpeaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium hover:bg-red-100 transition-colors"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop
            </button>
          )}

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearConversation}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-gray-200 text-gray-600 hover:text-red-600 hover:border-red-200 text-xs sm:text-sm font-medium transition-colors shadow-sm"
              title="Clear conversation"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Unsupported Browser Banner */}
      {!isSpeechRecognitionSupported && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-3 text-sm text-amber-900">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <p>
            Voice recognition is not supported in this browser — use the text input below to chat with BolBill.
          </p>
        </div>
      )}

      {/* Voice Error Banner with Retry */}
      {voiceError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-red-800">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <span>{voiceError.message}</span>
          </div>
          {voiceError.code !== 'unsupported' && (
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          )}
        </div>
      )}

      {/* Browser Voice Availability Notice */}
      {isTtsSupported && !voiceAvailability.available && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 flex items-center gap-2 text-xs text-slate-600">
          <VolumeX className="w-4 h-4 text-slate-500 shrink-0" />
          <span>
            Browser voice unavailable for {selectedLangName} ({speechCode}) — responses are shown as text.
          </span>
        </div>
      )}

      {/* Hero Mic Section */}
      <div className="rounded-3xl bg-gradient-to-br from-brand-50 via-white to-violet-50 border border-brand-100 p-6 sm:p-8 flex flex-col items-center gap-5 shadow-sm">
        <MicButton
          isRecording={isRecording}
          isProcessing={isProcessing}
          onClick={handleMicClick}
        />

        <div className="flex items-center gap-2">
          <span
            className={clsx(
              'inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold',
              isRecording
                ? 'bg-red-100 text-red-700'
                : isProcessing
                ? 'bg-brand-100 text-brand-700'
                : isSpeaking
                ? 'bg-violet-100 text-violet-700'
                : 'bg-gray-100 text-gray-600',
            )}
          >
            {(isRecording || isProcessing || isSpeaking) && (
              <span
                className={clsx(
                  'w-2 h-2 rounded-full animate-pulse',
                  isRecording
                    ? 'bg-red-500'
                    : isProcessing
                    ? 'bg-brand-600'
                    : 'bg-violet-600',
                )}
              />
            )}
            {statusLabel}
          </span>
          <span className="text-xs text-gray-400">({speechCode})</span>
        </div>

        <TranscriptArea
          transcript={transcript}
          isRecording={isRecording}
          onClear={handleClearTranscript}
        />

        {/* Manual Text Input Fallback */}
        <form onSubmit={handleManualSubmit} className="w-full flex gap-2">
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Type a command (e.g., 'Show pending bills' or 'Bijli ka bill bhar do')..."
            disabled={isProcessing}
            className="input-field flex-1 bg-white"
          />
          <button
            type="submit"
            disabled={!manualInput.trim() || isProcessing}
            className="btn-primary shrink-0 px-4"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>

      {/* Conversational History */}
      <ConversationHistory
        messages={messages}
        isProcessing={isProcessing}
        isSpeaking={isSpeaking}
        speakingMessageId={speakingMessageId}
        onReplay={handleReplayMessage}
        onStopSpeaking={stopSpeaking}
        onSelectSuggestion={handleSuggestionSelect}
      />

      {/* Categorized Suggested Commands */}
      <SuggestedCommands onSelect={handleSuggestionSelect} disabled={isProcessing} />

      {/* Simulated UPI Payment Modal */}
      <UpiPaymentModal
        isOpen={Boolean(pendingPayment)}
        onClose={() => setPendingPayment(null)}
        bill={
          pendingPayment
            ? {
                id: pendingPayment.billId,
                name: pendingPayment.billName,
                provider: pendingPayment.biller,
                amount: pendingPayment.amount,
                dueDate: pendingPayment.dueDate,
                category: pendingPayment.category || 'utilities',
              }
            : null
        }
        onPaymentSuccess={handlePaymentSuccess}
        onCancel={handleCancelPayment}
      />
    </div>
  )
}
