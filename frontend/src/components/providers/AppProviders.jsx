import { QueryClientProvider } from '@tanstack/react-query'
import { LazyMotion, MotionConfig } from 'motion/react'
import { RoleProvider } from '../../features/session/RoleProvider'
import { ToastProvider } from '../ui/ToastProvider'

const loadMotionFeatures = () =>
  import('../../lib/motionFeatures').then((module) => module.default)

/**
 * Providers shared by the app and the tests.
 * LazyMotion (strict): components use `m.*` from motion/react-m; the animation
 * features load in their own chunk.
 * MotionConfig reducedMotion="user" turns off transform and layout animations
 * when the OS asks for reduced motion; src/lib/motion.js also swaps blur and
 * scale variants for plain fades.
 */
export function AppProviders({ queryClient, role, children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <LazyMotion features={loadMotionFeatures} strict>
        <MotionConfig reducedMotion="user">
          <RoleProvider initialRole={role}>
            <ToastProvider>{children}</ToastProvider>
          </RoleProvider>
        </MotionConfig>
      </LazyMotion>
    </QueryClientProvider>
  )
}
