"use client"

import { useCallback, useEffect, useRef } from "react"

export function useScanFeedback(soundOn: boolean) {
  const audioRef = useRef<AudioContext | null>(null)

  useEffect(() => {
    return () => {
      void audioRef.current?.close().catch(() => {})
      audioRef.current = null
    }
  }, [])

  const prepare = useCallback(() => {
    if (!soundOn) {
      return null
    }
    try {
      audioRef.current ??= new AudioContext()
      void audioRef.current.resume().catch(() => {})
      return audioRef.current
    } catch {
      return null
    }
  }, [soundOn])

  const notify = useCallback(() => {
    navigator.vibrate?.([200, 100, 200])
    const audio = prepare()
    if (!audio) {
      return
    }
    const start = audio.currentTime
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    oscillator.connect(gain)
    gain.connect(audio.destination)
    oscillator.frequency.setValueAtTime(800, start)
    oscillator.frequency.setValueAtTime(1000, start + 0.1)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.3, start + 0.05)
    gain.gain.linearRampToValueAtTime(0, start + 0.2)
    oscillator.start(start)
    oscillator.stop(start + 0.2)
  }, [prepare])

  return { prepare, notify }
}
