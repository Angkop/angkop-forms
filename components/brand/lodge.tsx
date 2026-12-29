'use client'

import { motion, MotionConfig } from 'motion/react'
import { useMemo } from 'react'
import { stackLogs } from '@/lib/log-pile'
import { cn } from '@/lib/utils'
import { BeaverFace } from './beaver'

const WIDTH = 480
const HEIGHT = 380
const WATERLINE = 326

/** The cut end of a log, centred on 0,0. */
const LogEnd = ({ radius }: { radius: number }) => (
  <>
    <circle r={radius - 1} className='fill-bark' />
    <circle r={radius * 0.82} className='fill-wood' />
    <g className='fill-none stroke-wood-grain' strokeWidth={Math.max(1, radius * 0.07)}>
      <circle r={radius * 0.56} />
      <circle r={radius * 0.28} />
    </g>
  </>
)

type LodgeProps = {
  /** Logs in the finished lodge. */
  total: number
  /** Logs placed so far. The rest are drawn as outlines. */
  built: number
  className?: string
}

/** The beaver's lodge. It is a progress picture: one log for each thing finished, and the beaver
    climbs as the pile grows. Decorative, so whatever it counts must also be written as text. */
export const Lodge = ({ total, built, className }: LodgeProps) => {
  const { logs, radius } = useMemo(() => {
    const rows = Math.ceil((Math.sqrt(8 * total + 1) - 1) / 2)
    const size = Math.min(34, 170 / rows)
    return { radius: size, logs: stackLogs(total, size) }
  }, [total])
  const top = built > 0 ? Math.min(...logs.slice(0, built).map((log) => log.y - radius)) : 0

  return (
    <MotionConfig reducedMotion='user'>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden='true'
        className={cn('block w-full overflow-visible', className)}
      >
        <g transform={`translate(${WIDTH / 2} ${WATERLINE + 6})`} className='fill-none stroke-white/40'>
          {logs.slice(built).map((log, index) => (
            <circle key={index} cx={log.x} cy={log.y} r={radius - 2.5} strokeWidth='1.5' strokeDasharray='4 5' />
          ))}
        </g>
        <motion.g
          initial={{ x: WIDTH / 2 - 65, y: WATERLINE }}
          // Sits behind the pile, with its head above the highest log. It climbs just after the logs land.
          animate={{ x: WIDTH / 2 - 65, y: WATERLINE + (built > 0 ? top - 106 : -82) }}
          transition={{ type: 'spring', stiffness: 60, damping: 15, delay: 0.25 }}
        >
          <g transform='scale(1.08)'>
            <rect x='12' y='112' width='96' height='300' fill='#ecfdf5' />
            <BeaverFace />
          </g>
        </motion.g>
        <g transform={`translate(${WIDTH / 2} ${WATERLINE + 6})`}>
          {logs.slice(0, built).map((log, index) => (
            <g key={index} transform={`translate(${log.x} ${log.y})`}>
              <motion.g
                initial={{ y: -70, opacity: 0, rotate: -40 }}
                animate={{ y: 0, opacity: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 210, damping: 17, delay: Math.min(index * 0.03, 0.5) }}
              >
                <LogEnd radius={radius} />
              </motion.g>
            </g>
          ))}
        </g>
        <g className='animate-river'>
          <path
            // Runs far past both sides, so the river reaches the edges of whatever holds the scene.
            d={`M-1600 ${WATERLINE} ${Array.from({ length: 48 }, () => 'q 20 -9 40 0 t 40 0').join(' ')} V ${HEIGHT + 2} H -1600 Z`}
            className='fill-river'
          />
        </g>
      </svg>
    </MotionConfig>
  )
}

/** The same count as a single row, for a narrow header. */
export const LogRow = ({ total, built }: Omit<LodgeProps, 'className'>) => (
  <MotionConfig reducedMotion='user'>
    <svg viewBox={`0 0 ${total * 26} 26`} aria-hidden='true' className='block h-5 w-auto'>
      {Array.from({ length: total }, (_, index) => (
        <g key={index} transform={`translate(${index * 26 + 13} 13)`}>
          <circle r='10.5' className='fill-muted stroke-input' strokeWidth='1.5' strokeDasharray='3 3' />
          {index < built && (
            <motion.g
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 18 }}
            >
              <LogEnd radius={13} />
            </motion.g>
          )}
        </g>
      ))}
    </svg>
  </MotionConfig>
)
