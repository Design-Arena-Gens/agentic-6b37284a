'use client'

import { useState, useEffect, useRef } from 'react'

type Mode = 'pomodoro' | 'shortBreak' | 'longBreak'

interface DailyStats {
  date: string
  completedCycles: number
  totalFocusTime: number
  totalBreakTime: number
}

const DURATIONS = {
  pomodoro: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
}

export default function PomodoroApp() {
  const [mode, setMode] = useState<Mode>('pomodoro')
  const [timeLeft, setTimeLeft] = useState(DURATIONS.pomodoro)
  const [isActive, setIsActive] = useState(false)
  const [completedCycles, setCompletedCycles] = useState(0)
  const [dailyStats, setDailyStats] = useState<DailyStats>({
    date: new Date().toDateString(),
    completedCycles: 0,
    totalFocusTime: 0,
    totalBreakTime: 0,
  })

  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      audioRef.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSpzxfHVjjoIEl+z6+qsWBMJPJbb8dBvIwUuhM/v4Z1EChJLq+LwrnMhBSKAze/ekUUIDmO56++qWRQIKXzM8OCSPwoIUK3j8LdoIAUjgMfv4ZlECw0='
      )
    }

    const savedStats = localStorage.getItem('pomodoroStats')
    if (savedStats) {
      const parsed = JSON.parse(savedStats)
      const today = new Date().toDateString()

      if (parsed.date === today) {
        setDailyStats(parsed)
        setCompletedCycles(parsed.completedCycles)
      } else {
        const newStats = {
          date: today,
          completedCycles: 0,
          totalFocusTime: 0,
          totalBreakTime: 0,
        }
        setDailyStats(newStats)
        localStorage.setItem('pomodoroStats', JSON.stringify(newStats))
      }
    }
  }, [])

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((time) => time - 1)
      }, 1000)
    } else if (timeLeft === 0) {
      handleTimerComplete()
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isActive, timeLeft])

  const handleTimerComplete = () => {
    setIsActive(false)

    if (audioRef.current) {
      audioRef.current.play().catch(() => {})
    }

    const newStats = { ...dailyStats }

    if (mode === 'pomodoro') {
      const newCompletedCycles = completedCycles + 1
      setCompletedCycles(newCompletedCycles)
      newStats.completedCycles = newCompletedCycles
      newStats.totalFocusTime += DURATIONS.pomodoro

      if (newCompletedCycles % 4 === 0) {
        setMode('longBreak')
        setTimeLeft(DURATIONS.longBreak)
      } else {
        setMode('shortBreak')
        setTimeLeft(DURATIONS.shortBreak)
      }
    } else {
      newStats.totalBreakTime += mode === 'shortBreak' ? DURATIONS.shortBreak : DURATIONS.longBreak
      setMode('pomodoro')
      setTimeLeft(DURATIONS.pomodoro)
    }

    setDailyStats(newStats)
    localStorage.setItem('pomodoroStats', JSON.stringify(newStats))
  }

  const toggleTimer = () => {
    setIsActive(!isActive)
  }

  const resetTimer = () => {
    setIsActive(false)
    setTimeLeft(DURATIONS[mode])
  }

  const changeMode = (newMode: Mode) => {
    setMode(newMode)
    setTimeLeft(DURATIONS[newMode])
    setIsActive(false)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const formatMinutes = (seconds: number) => {
    return Math.floor(seconds / 60)
  }

  return (
    <div className="container">
      <div className="header">
        <h1>🍅 Pomodoro Timer</h1>
      </div>

      <div className="mode-selector">
        <button
          className={`mode-btn ${mode === 'pomodoro' ? 'active' : ''}`}
          onClick={() => changeMode('pomodoro')}
        >
          Pomodoro
        </button>
        <button
          className={`mode-btn ${mode === 'shortBreak' ? 'active' : ''}`}
          onClick={() => changeMode('shortBreak')}
        >
          Short Break
        </button>
        <button
          className={`mode-btn ${mode === 'longBreak' ? 'active' : ''}`}
          onClick={() => changeMode('longBreak')}
        >
          Long Break
        </button>
      </div>

      <div className="timer-display">
        <div className="time">{formatTime(timeLeft)}</div>
      </div>

      <div className="controls">
        <button className="control-btn start-btn" onClick={toggleTimer}>
          {isActive ? 'Pause' : 'Start'}
        </button>
        <button className="control-btn reset-btn" onClick={resetTimer}>
          Reset
        </button>
      </div>

      <div className="stats">
        <h2>📊 Today's Stats</h2>
        <div className="stat-row">
          <span className="stat-label">Completed Cycles</span>
          <span className="stat-value">
            <span className="cycle-badge">{dailyStats.completedCycles}</span>
          </span>
        </div>
        <div className="stat-row">
          <span className="stat-label">Focus Time</span>
          <span className="stat-value">{formatMinutes(dailyStats.totalFocusTime)} min</span>
        </div>
        <div className="stat-row">
          <span className="stat-label">Break Time</span>
          <span className="stat-value">{formatMinutes(dailyStats.totalBreakTime)} min</span>
        </div>
        <div className="stat-row">
          <span className="stat-label">Total Time</span>
          <span className="stat-value">
            {formatMinutes(dailyStats.totalFocusTime + dailyStats.totalBreakTime)} min
          </span>
        </div>
      </div>
    </div>
  )
}
