'use client'
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Goal } from 'lucide-react'

const SPLASH_MS = 3000

export function Splash({ onDone }: { onDone: () => void }) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const t = setTimeout(() => {
      setVisible(false)
      setTimeout(onDone, 600)
    }, SPLASH_MS)
    return () => clearTimeout(t)
  }, [onDone])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-sidebar"
        >
          <div className="absolute inset-0 pitch-pattern opacity-20" />
          <motion.div
            className="absolute -top-20 h-96 w-96 rounded-full bg-primary/20 blur-3xl"
            animate={{ scale: [1, 1.2, 1], opacity: [0.4, 0.6, 0.4] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          />
          <motion.div
            className="absolute bottom-0 h-80 w-80 rounded-full bg-chart-2/20 blur-3xl"
            animate={{ scale: [1, 1.15, 1], opacity: [0.3, 0.5, 0.3] }}
            transition={{ duration: 3, repeat: Infinity }}
          />

          <div className="relative z-10 flex flex-col items-center gap-6">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.1 }}
              className="flex h-24 w-24 items-center justify-center rounded-3xl bg-primary text-primary-foreground shadow-2xl"
            >
              <Goal className="h-14 w-14" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.5 }}
              className="text-center"
            >
              <h1 className="text-2xl font-bold tracking-tight text-sidebar-foreground">
                SportsFlow
              </h1>
              <p className="mt-1 text-sm text-sidebar-foreground/60">
                Plataforma de Gestão Esportiva
              </p>
            </motion.div>

            <div className="relative h-1 w-48 overflow-hidden rounded-full bg-sidebar-accent">
              <motion.div
                className="absolute left-0 top-0 h-full rounded-full bg-primary"
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: SPLASH_MS / 1000, ease: 'easeInOut' }}
              />
            </div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="text-xs text-sidebar-foreground/40"
            >
              Carregando dados...
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
