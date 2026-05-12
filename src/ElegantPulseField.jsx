import { useMemo } from 'react'
import { motion } from 'framer-motion'

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const DOT_COUNT = 500
const FIELD_SIZE = 820
const FIELD_RADIUS = 350

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export default function ElegantPulseField({ intensity = 0 }) {
  const reactiveIntensity = clamp(intensity, 0, 1)
  const dots = useMemo(() => {
    return Array.from({ length: DOT_COUNT }, (_, index) => {
      const seedIndex = index + 12
      const radius = Math.sqrt(seedIndex) * 14.2
      const theta = seedIndex * GOLDEN_ANGLE
      const normalizedRadius = clamp(radius / FIELD_RADIUS, 0, 1)

      return {
        delay: normalizedRadius * 2.2,
        radius,
        normalizedRadius,
        size: 1.55 + normalizedRadius * 5.4,
        theta,
        x: Math.cos(theta) * radius,
        y: Math.sin(theta) * radius,
      }
    })
  }, [])

  const pulseDuration = 4.8 - reactiveIntensity * 1.1
  const fieldScale = 0.94 + reactiveIntensity * 0.03

  return (
    <div className="pulse-field" aria-hidden="true">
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
          const push = 5 + dot.normalizedRadius * 9 + reactiveIntensity * 13
          const pushX = Math.cos(dot.theta) * push
          const pushY = Math.sin(dot.theta) * push
          const bloom = 1.28 + dot.normalizedRadius * 0.2 + reactiveIntensity * 0.44
          const restingOpacity = 0.22 + reactiveIntensity * 0.08
          const peakOpacity = 0.66 + reactiveIntensity * 0.34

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
                filter: ['blur(0px)', 'blur(0.35px)', 'blur(0.85px)', 'blur(0.18px)', 'blur(0px)'],
                opacity: [restingOpacity, 0.36, peakOpacity, 0.42, restingOpacity],
                scale: [0.88, 1.08, bloom, 1.1, 0.88],
                x: [dot.x, dot.x + pushX, dot.x - pushX * 0.16, dot.x],
                y: [dot.y, dot.y + pushY, dot.y - pushY * 0.16, dot.y],
              }}
              transition={{
                delay: dot.delay,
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
