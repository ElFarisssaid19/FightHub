import { QueryClientProvider } from '@tanstack/react-query'
import { LazyMotion, MotionConfig } from 'motion/react'
import { ToastProvider } from '../ui/ToastProvider'
import { ApiBridge } from './ApiBridge'

const loadMotionFeatures = () =>
  import('../../lib/motionFeatures').then((module) => module.default)

/**
 * Providers shared by the app and the tests.
 * LazyMotion (strict): components use `m.*` from motion/react-m; the animation
 * features load in their own chunk.
 * MotionConfig reducedMotion="user" turns off transform and layout animations
 * when the OS asks for reduced motion; src/lib/motion.js also swaps blur and
 * scale variants for plain fades.
 * ApiBridge wires the Axios error handlers (401, 429) to the cache and toasts.
 */
export function AppProviders({ queryClient, children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <LazyMotion features={loadMotionFeatures} strict>
        <MotionConfig reducedMotion="user">
          <ToastProvider>
            <ApiBridge />
            {children}
          </ToastProvider>
        </MotionConfig>
      </LazyMotion>
    </QueryClientProvider>
  )
}
