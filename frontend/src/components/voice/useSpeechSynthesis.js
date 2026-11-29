import { useState, useEffect, useRef, useCallback, useMemo } from 'react'

/**
 * Custom hook wrapping the Web Speech Synthesis API (TTS) with
 * multilingual Indian voice selection, availability detection,
 * auto-speak toggle, and cleanup.
 */
export function useSpeechSynthesis(activeSpeechCode = 'en-IN') {
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [autoSpeak, setAutoSpeak] = useState(true)
  const [voices, setVoices] = useState([])
  const utteranceRef = useRef(null)

  useEffect(() => {
    if (!isSupported) return

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices() || []
      setVoices(available)
    }

    loadVoices()
    const prevHandler = window.speechSynthesis.onvoiceschanged
    window.speechSynthesis.onvoiceschanged = loadVoices
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices)

    return () => {
      if (window.speechSynthesis.onvoiceschanged === loadVoices) {
        window.speechSynthesis.onvoiceschanged = prevHandler || null
      }
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices)
      window.speechSynthesis.cancel()
    }
  }, [isSupported])

  const findLanguageVoice = useCallback(
    (speechCode = 'en-IN') => {
      if (!voices.length) return null
      const target = speechCode.toLowerCase()
      const prefix = target.split('-')[0]

      return (
        voices.find((v) => v.lang.toLowerCase() === target) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(`${prefix}-`)) ||
        voices.find((v) => v.lang.toLowerCase() === prefix) ||
        null
      )
    },
    [voices],
  )

  const pickVoiceWithFallback = useCallback(
    (speechCode = 'en-IN') => {
      return (
        findLanguageVoice(speechCode) ||
        voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
        voices.find((v) => v.default) ||
        null
      )
    },
    [findLanguageVoice, voices],
  )

  const voiceAvailability = useMemo(() => {
    if (!isSupported) {
      return { available: false, voiceName: null, speechCode: activeSpeechCode }
    }
    const matched = findLanguageVoice(activeSpeechCode)
    return {
      available: Boolean(matched),
      voiceName: matched?.name || null,
      speechCode: activeSpeechCode,
    }
  }, [isSupported, findLanguageVoice, activeSpeechCode])

  const stop = useCallback(() => {
    if (!isSupported) return
    window.speechSynthesis.cancel()
    utteranceRef.current = null
    setIsSpeaking(false)
  }, [isSupported])

  const speak = useCallback(
    (text, speechCode = activeSpeechCode) => {
      if (!isSupported || !text?.trim()) return false
      const exactOrPrefix = findLanguageVoice(speechCode)
      const fallbackVoice = pickVoiceWithFallback(speechCode)

      // Avoid silent failure when browser has no voice for the selected non-English language
      if (!exactOrPrefix && !speechCode.toLowerCase().startsWith('en')) {
        return false
      }

      try {
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = speechCode
        if (exactOrPrefix || fallbackVoice) {
          utterance.voice = exactOrPrefix || fallbackVoice
        }
        utterance.rate = 1
        utterance.pitch = 1

        utterance.onstart = () => setIsSpeaking(true)
        utterance.onend = () => {
          utteranceRef.current = null
          setIsSpeaking(false)
        }
        utterance.onerror = () => {
          utteranceRef.current = null
          setIsSpeaking(false)
        }

        utteranceRef.current = utterance
        window.speechSynthesis.speak(utterance)
        return true
      } catch {
        utteranceRef.current = null
        setIsSpeaking(false)
        return false
      }
    },
    [isSupported, activeSpeechCode, findLanguageVoice, pickVoiceWithFallback],
  )

  const toggleAutoSpeak = useCallback(() => {
    setAutoSpeak((prev) => {
      const next = !prev
      if (!next && isSupported) {
        window.speechSynthesis.cancel()
        setIsSpeaking(false)
      }
      return next
    })
  }, [isSupported])

  return {
    isSupported,
    isSpeaking,
    autoSpeak,
    toggleAutoSpeak,
    voiceAvailability,
    speak,
    stop,
  }
}
