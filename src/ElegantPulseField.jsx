import { useMemo } from 'react'
import { motion } from 'framer-motion'

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const DOT_COUNT = 500
const FIELD_SIZE = 820
const FIELD_RADIUS = 350
const STATE_SETTINGS = {
  high: {
    bloom: 0.92,
    delayScale: 1.25,
    duration: 3.15,
    jitter: 18,
    opacity: 0.72,
    push: 1.55,
    reach: 0.58,
    recoil: 0.34,
    sync: 0.34,
  },
  initializing: {
    bloom: 0.58,
    delayScale: 2.85,
    duration: 6.2,
    jitter: 4,
    opacity: 0.48,
    push: 0.5,
    reach: 0.62,
    recoil: 0.1,
    sync: 0.58,
  },
  moderate: {
    bloom: 0.78,
    delayScale: 2.25,
    duration: 4.35,
    jitter: 7,
    opacity: 0.78,
    push: 0.95,
    reach: 0.82,
    recoil: 0.2,
    sync: 0.76,
  },
  quiet: {
    bloom: 1,
    delayScale: 1.82,
    duration: 4.7,
    jitter: 0,
    opacity: 1,
    push: 0.82,
    reach: 1,
    recoil: 0.16,
    sync: 1,
  },
  recovery: {
    bloom: 0.9,
    delayScale: 2.05,
    duration: 5.05,
    jitter: 3,
    opacity: 0.86,
    push: 0.74,
    reach: 0.9,
    recoil: 0.14,
    sync: 0.88,
  },
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export default function ElegantPulseField({ intensity = 0, state = 'initializing' }) {
  const reactiveIntensity = clamp(intensity, 0, 1)
  const settings = STATE_SETTINGS[state] ?? STATE_SETTINGS.initializing
  const dots = useMemo(() => {
    return Array.from({ length: DOT_COUNT }, (_, index) => {
      const seedIndex = index + 12
      const radius = Math.sqrt(seedIndex) * 14.2
      const theta = seedIndex * GOLDEN_ANGLE
      const normalizedRadius = clamp(radius / FIELD_RADIUS, 0, 1)
      const variance = Math.sin(seedIndex * 12.9898) * 43758.5453
      const drift = variance - Math.floor(variance)

      return {
        delay: normalizedRadius,
        drift,
        lag: drift * 0.42,
        radius,
        normalizedRadius,
        size: 1.55 + normalizedRadius * 5.4,
        theta,
        x: Math.cos(theta) * radius,
        y: Math.sin(theta) * radius,
      }
    })
  }, [])

  const pulseDuration = settings.duration - reactiveIntensity * 0.55
  const fieldScale = 0.94 + reactiveIntensity * 0.03 + (state === 'high' ? 0.018 : 0)

  return (
    <div className={`pulse-field pulse-field--${state}`} aria-hidden="true">
      <motion.div
        className="pulse-field__cloud"
        style={{ height: FIELD_SIZE, width: FIELD_SIZE }}
        animate={{ scale: [fieldScale, fieldScale + 0.006, fieldScale] }}
        transition={{
          duration: 8,
          ease: 'easeInOut',
          repeat: Infinity,
        }}
      >
        {dots.map((dot, index) => {
          const reachesDot = dot.normalizedRadius <= settings.reach || dot.drift > 0.68
          const deadZone = state === 'high' && dot.normalizedRadius > 0.42 && dot.drift < 0.24
          const fragmented = (state === 'moderate' || state === 'high') && dot.drift > settings.sync
          const jitter = settings.jitter * (dot.drift - 0.5)
          const push =
            (5 + dot.normalizedRadius * 9 + reactiveIntensity * 13) *
            settings.push *
            (reachesDot ? 1 : 0.18)
          const pushX = Math.cos(dot.theta) * push + jitter
          const pushY = Math.sin(dot.theta) * push - jitter * 0.65
          const bloom =
            (1.28 + dot.normalizedRadius * 0.2 + reactiveIntensity * 0.44) *
            settings.bloom *
            (fragmented ? 0.82 : 1)
          const restingOpacity =
            (0.32 + reactiveIntensity * 0.1) *
            settings.opacity *
            (deadZone ? 0.2 : reachesDot ? 1 : 0.42)
          const peakOpacity =
            (0.82 + reactiveIntensity * 0.18) *
            settings.opacity *
            (deadZone ? 0.28 : reachesDot ? 1 : 0.46)
          const delay =
            dot.delay * settings.delayScale +
            (fragmented ? dot.lag : 0) +
            (state === 'high' ? dot.drift * 0.55 : 0)
          const recoil = settings.recoil

          return (
            <motion.span
              className="pulse-field__dot"
              key={index}
              style={{
                height: dot.size,
                left: '50%',
                top: '50%',
                width: dot.size,
                willChange: 'transform, opacity, filter',
              }}
              animate={{
                filter:
                  state === 'high'
                    ? ['blur(0.2px)', 'blur(1.1px)', 'blur(0.4px)', 'blur(1.4px)', 'blur(0.2px)']
                    : ['blur(0px)', 'blur(0.35px)', 'blur(0.85px)', 'blur(0.18px)', 'blur(0px)'],
                opacity:
                  state === 'high'
                    ? [restingOpacity, peakOpacity * 0.42, peakOpacity, restingOpacity * 0.52, restingOpacity]
                    : [restingOpacity, peakOpacity * 0.54, peakOpacity, peakOpacity * 0.62, restingOpacity],
                scale:
                  state === 'high'
                    ? [0.82, 1.16, bloom * 0.74, 1.28, 0.82]
                    : [0.88, 1.08, bloom, 1 + recoil, 0.88],
                x: [dot.x, dot.x + pushX, dot.x - pushX * recoil, dot.x + jitter * 0.18, dot.x],
                y: [dot.y, dot.y + pushY, dot.y - pushY * recoil, dot.y - jitter * 0.12, dot.y],
              }}
              transition={{
                delay,
                duration: pulseDuration,
                ease: [0.22, 1, 0.36, 1],
                repeat: Infinity,
              }}
            />
          )
        })}
      </motion.div>
    </div>
  )
}
