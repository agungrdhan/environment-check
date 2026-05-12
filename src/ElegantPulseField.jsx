import { memo, useMemo } from 'react'
import { motion } from 'framer-motion'

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const DOT_COUNT = 500
const FIELD_SIZE = 720
const FIELD_RADIUS = 320
const STATE_SETTINGS = {
  high: {
    bloom: 0.92,
    delayScale: 1.25,
    duration: 2.75,
    jitter: 20,
    opacity: 0.8,
    push: 1.95,
    reach: 0.82,
    recoil: 0.34,
    sync: 0.34,
  },
  moderate: {
    bloom: 0.96,
    delayScale: 2,
    duration: 3.8,
    jitter: 9,
    opacity: 0.86,
    push: 1.42,
    reach: 0.95,
    recoil: 0.2,
    sync: 0.76,
  },
  quiet: {
    bloom: 1.08,
    delayScale: 1.62,
    duration: 4.05,
    jitter: 0,
    opacity: 1,
    push: 1.22,
    reach: 1,
    recoil: 0.16,
    sync: 1,
  },
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function ElegantPulseField({ state = 'quiet' }) {
  const settings = STATE_SETTINGS[state] ?? STATE_SETTINGS.quiet
  const dots = useMemo(() => {
    return Array.from({ length: DOT_COUNT }, (_, index) => {
      const seedIndex = index + 12
      const radius = 66 + Math.sqrt(seedIndex) * 11.6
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

  const pulseDuration = settings.duration
  const fieldScale = 0.955 + (state === 'high' ? 0.02 : 0)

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
          const wavePresence = reachesDot ? 1 : 0.55
          const deadZonePresence = deadZone ? 0.48 : 1
          const push =
            (10 + dot.normalizedRadius * 13) *
            settings.push *
            wavePresence *
            deadZonePresence
          const pushX = Math.cos(dot.theta) * push + jitter
          const pushY = Math.sin(dot.theta) * push - jitter * 0.65
          const edgeBloomDamping = 1 - dot.normalizedRadius * 0.34
          const bloom =
            (1.34 + dot.normalizedRadius * 0.1) *
            settings.bloom *
            edgeBloomDamping *
            wavePresence *
            deadZonePresence *
            (fragmented ? 0.82 : 1)
          const restingOpacity =
            0.38 *
            settings.opacity *
            deadZonePresence *
            (reachesDot ? 1 : 0.68)
          const peakOpacity =
            0.98 *
            settings.opacity *
            deadZonePresence *
            (reachesDot ? 1 : 0.72)
          const phaseOffset =
            dot.delay * settings.delayScale +
            (fragmented ? dot.lag : 0) +
            (state === 'high' ? dot.drift * 0.55 : 0)
          const delay = -((pulseDuration - phaseOffset) % pulseDuration)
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
                    ? [restingOpacity, peakOpacity, peakOpacity * 0.72, restingOpacity * 0.62, restingOpacity]
                    : [restingOpacity, peakOpacity, peakOpacity * 0.76, peakOpacity * 0.56, restingOpacity],
                scale:
                  state === 'high'
                    ? [0.84, bloom * 0.9, 1.02, 0.92, 0.84]
                    : [0.86, bloom, 1 + recoil * 0.32, 0.94, 0.86],
                x:
                  state === 'high'
                    ? [dot.x, dot.x + pushX, dot.x - pushX * recoil, dot.x - pushX * 0.08, dot.x]
                    : [dot.x, dot.x + pushX, dot.x - pushX * recoil, dot.x - pushX * 0.06, dot.x],
                y:
                  state === 'high'
                    ? [dot.y, dot.y + pushY, dot.y - pushY * recoil, dot.y - pushY * 0.08, dot.y]
                    : [dot.y, dot.y + pushY, dot.y - pushY * recoil, dot.y - pushY * 0.06, dot.y],
              }}
              transition={{
                delay,
                duration: pulseDuration,
                ease: [0.22, 1, 0.36, 1],
                times: [0, 0.3, 0.5, 0.72, 1],
                repeat: Infinity,
              }}
            />
          )
        })}
      </motion.div>
    </div>
  )
}

export default memo(ElegantPulseField)
