import { useRole } from '../../features/session/useRole'
import { cn } from '../../lib/cn'
import { SegmentedControl } from '../ui/SegmentedControl'

const OPTIONS = [
  { value: 'super_admin', label: 'Super admin' },
  { value: 'coach', label: 'Coach' },
]

/**
 * TEMPORARY, development only: switch the placeholder role to preview each
 * navigation. Lives in the account menu. Removed when real auth lands
 * (Phase 2).
 */
export function DevRoleSwitch({ className }) {
  const { role, setRole } = useRole()

  if (!import.meta.env.DEV) return null

  return (
    <div
      className={cn(
        'glass-inset flex flex-col gap-2 border-dashed p-2.5',
        className,
      )}
    >
      <p className="px-1 text-xs text-chalk-muted">
        Rôle simulé (développement)
      </p>
      <SegmentedControl
        label="Rôle simulé"
        size="sm"
        options={OPTIONS}
        value={role}
        onChange={setRole}
        className="w-full [&>button]:flex-1"
      />
    </div>
  )
}
