import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

const RADAR_POINTS = 24
const HISTORY_SEED = Array.from({ length: RADAR_POINTS }, () => 0)

function getNoiseLabel(level) {
  if (level < 0.18) return 'Quiet'
  if (level < 0.45) return 'Comfortable'
  if (level < 0.7) return 'Noisy'
  return 'Loud'
}

function getNoiseDescription(level) {
  if (level < 0.18) return 'Soft ambient sound, good for focus.'
  if (level < 0.45) return 'Normal room tone with mild activity nearby.'
  if (level < 0.7) return 'Noticeable activity around the microphone.'
  return 'High surrounding noise detected.'
}

function App() {
  const [status, setStatus] = useState('idle')
  const [noiseLevel, setNoiseLevel] = useState(0)
  const [peakLevel, setPeakLevel] = useState(0)
  const [noiseHistory, setNoiseHistory] = useState(HISTORY_SEED)
  const [message, setMessage] = useState(
    'Start the check to request microphone permission.',
  )

  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const dataArrayRef = useRef(null)
  const sourceRef = useRef(null)
  const streamRef = useRef(null)
  const animationFrameRef = useRef(null)
  const lastUiUpdateRef = useRef(0)

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }

      streamRef.current?.getTracks().forEach((track) => track.stop())
      sourceRef.current?.disconnect()
      audioContextRef.current?.close()
    }
  }, [])

  function analyzeNoise() {
    const analyser = analyserRef.current
    const dataArray = dataArrayRef.current

    if (!analyser || !dataArray) return

    analyser.getByteTimeDomainData(dataArray)

    let sumSquares = 0
    let peak = 0

    for (const sample of dataArray) {
      const centeredSample = (sample - 128) / 128
      sumSquares += centeredSample * centeredSample
      peak = Math.max(peak, Math.abs(centeredSample))
    }

    const rms = Math.sqrt(sumSquares / dataArray.length)
    const normalizedLevel = Math.min(1, rms * 5)
    const normalizedPeak = Math.min(1, peak * 2.6)
    const now = performance.now()

    if (now - lastUiUpdateRef.current > 80) {
      lastUiUpdateRef.current = now
      setNoiseLevel((currentLevel) => currentLevel * 0.55 + normalizedLevel * 0.45)
      setPeakLevel((currentPeak) => Math.max(normalizedPeak, currentPeak * 0.92))
      setNoiseHistory((history) => [...history.slice(1), normalizedLevel])
    }

    animationFrameRef.current = requestAnimationFrame(analyzeNoise)
  }

  function stopMonitoring() {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }

    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    sourceRef.current?.disconnect()
    sourceRef.current = null
    audioContextRef.current?.close()
    audioContextRef.current = null
    analyserRef.current = null
    dataArrayRef.current = null

    setStatus('idle')
    setNoiseLevel(0)
    setPeakLevel(0)
    setNoiseHistory(HISTORY_SEED)
    setMessage('Monitoring stopped. Start again whenever you are ready.')
  }

  async function startMonitoring() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext

    if (!navigator.mediaDevices?.getUserMedia || !AudioContextClass) {
      setStatus('unsupported')
      setMessage('This browser does not support microphone audio analysis.')
      return
    }

    try {
      setStatus('requesting')
      setMessage('Waiting for microphone permission...')

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      })

      const audioContext = new AudioContextClass()
      const analyser = audioContext.createAnalyser()
      const source = audioContext.createMediaStreamSource(stream)

      analyser.fftSize = 1024
      analyser.smoothingTimeConstant = 0.72
      source.connect(analyser)

      streamRef.current = stream
      audioContextRef.current = audioContext
      analyserRef.current = analyser
      sourceRef.current = source
      dataArrayRef.current = new Uint8Array(analyser.fftSize)
      lastUiUpdateRef.current = performance.now()

      setStatus('listening')
      setMessage('Listening locally in your browser. Audio is not uploaded.')
      animationFrameRef.current = requestAnimationFrame(analyzeNoise)
    } catch (error) {
      const permissionDenied =
        error instanceof DOMException &&
        (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError')

      setStatus(permissionDenied ? 'denied' : 'error')
      setMessage(
        permissionDenied
          ? 'Microphone permission was denied. Enable it in your browser settings to try again.'
          : 'Could not start the microphone. Check your input device and try again.',
      )
    }
  }

  const noiseLabel = getNoiseLabel(noiseLevel)
  const noiseDescription = getNoiseDescription(noiseLevel)
  const displayLevel = Math.round(noiseLevel * 100)
  const displayPeak = Math.round(peakLevel * 100)
  const meterStyle = useMemo(
    () => ({
      '--noise-level': noiseLevel,
      '--noise-scale': 0.9 + noiseLevel * 0.55,
      '--sweep-speed': `${Math.max(1.6, 5 - noiseLevel * 3)}s`,
    }),
    [noiseLevel],
  )

  return (
    <main className="noise-check">
      <section className="hero-panel">
        <p className="eyebrow">Browser environment check</p>
        <h1>Live surrounding noise radar</h1>
        <p className="intro">
          Use your device microphone to estimate the ambient noise around you and
          visualize it as a real-time radar pulse.
        </p>

        <div className="actions" aria-live="polite">
          {status === 'listening' ? (
            <button type="button" className="secondary-button" onClick={stopMonitoring}>
              Stop monitoring
            </button>
          ) : (
            <button
              type="button"
              className="primary-button"
              onClick={startMonitoring}
              disabled={status === 'requesting'}
            >
              {status === 'requesting' ? 'Requesting access...' : 'Start noise check'}
            </button>
          )}
          <span className={`status-pill status-${status}`}>{message}</span>
        </div>
      </section>

      <section className="radar-panel" style={meterStyle}>
        <div className="radar-card" aria-label={`Current noise level: ${displayLevel}%`}>
          <div className="radar">
            <span className="radar-ring radar-ring-1"></span>
            <span className="radar-ring radar-ring-2"></span>
            <span className="radar-ring radar-ring-3"></span>
            <span className="radar-sweep"></span>
            <span className="radar-core"></span>

            {noiseHistory.map((level, index) => {
              const angle = (index / noiseHistory.length) * Math.PI * 2
              const radius = 34 + level * 42
              const x = 50 + Math.cos(angle) * radius
              const y = 50 + Math.sin(angle) * radius

              return (
                <span
                  className="radar-blip"
                  key={`${index}-${Math.round(level * 100)}`}
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    opacity: 0.2 + level * 0.8,
                    transform: `translate(-50%, -50%) scale(${0.7 + level * 1.7})`,
                  }}
                />
              )
            })}
          </div>

          <svg className="waveform" viewBox="0 0 320 82" aria-hidden="true">
            <polyline
              points={noiseHistory
                .map((level, index) => {
                  const x = (index / (noiseHistory.length - 1)) * 320
                  const y = 70 - level * 58
                  return `${x},${y}`
                })
                .join(' ')}
            />
          </svg>
        </div>

        <div className="readout">
          <div>
            <span className="readout-label">Current level</span>
            <strong>{displayLevel}%</strong>
          </div>
          <div>
            <span className="readout-label">Peak</span>
            <strong>{displayPeak}%</strong>
          </div>
          <div>
            <span className="readout-label">Environment</span>
            <strong>{noiseLabel}</strong>
          </div>
        </div>

        <div className="meter">
          <span className="meter-fill"></span>
        </div>

        <p className="summary">{noiseDescription}</p>
        <p className="privacy-note">
          The microphone stream is processed with the Web Audio API on this page only.
        </p>
      </section>

      <section className="info-grid">
        <div>
          <h2>How it works</h2>
          <p>
            The app samples microphone amplitude in real time, smooths the signal,
            and maps it to a relative noise score for quick environment checks.
          </p>
        </div>
        <div>
          <h2>Best results</h2>
          <p>
            Keep the device uncovered, stay near your usual working position, and
            watch the radar for a few seconds to understand the room trend.
          </p>
        </div>
      </section>
    </main>
  )
}

export default App
