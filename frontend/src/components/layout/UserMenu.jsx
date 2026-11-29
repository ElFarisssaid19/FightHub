import { ChevronDown, LogOut, Settings, UserRound } from 'lucide-react'
import { Link } from 'react-router'
import { useRole } from '../../features/session/useRole'
import { cn } from '../../lib/cn'
import { ROLES } from '../../lib/domain'
import { Avatar } from '../ui/Avatar'
import { Popover } from '../ui/Popover'
import { useToast } from '../ui/useToast'
import { DevRoleSwitch } from './DevRoleSwitch'

/** Placeholder user (no auth before Phase 2). */
const DEMO_USERS = {
  super_admin: { name: 'Leïla Bennani' },
  coach: { name: 'Youssef El Amrani' },
}

const itemClasses =
  'flex h-10 w-full cursor-pointer items-center gap-3 rounded-sm px-3 text-left text-sm text-chalk transition-colors duration-(--duration-fast) hover:bg-chalk/10'

/**
 * Account menu: who is signed in, the development role switch, profile,
 * settings and sign out. The panel grows out of the avatar capsule.
 *
 * @param {{ compact?: boolean }} props compact: avatar only (phones)
 */
export function UserMenu({ compact = false }) {
  const { role } = useRole()
  const { toast } = useToast()
  const user = DEMO_USERS[role]
  const soon = () =>
    toast({
      title: 'Disponible à la phase 2',
      description: 'Les comptes arrivent avec l’authentification.',
    })

  return (
    <Popover
      label="Mon compte"
      trigger={(props) => (
        <button
          {...props}
          aria-label="Menu du compte"
          className={cn(
            'flex h-11 cursor-pointer items-center gap-2.5 rounded-full py-1 pl-1 transition-colors duration-(--duration-fast) hover:bg-chalk/10',
            compact ? 'pr-1' : 'pr-3',
          )}
        >
          <Avatar name={user.name} size="sm" />
          {!compact && (
            <>
              <span className="hidden min-w-0 flex-col text-left leading-tight xl:flex">
                <span className="truncate text-sm font-medium text-chalk">
                  {user.name}
                </span>
                <span className="truncate text-xs text-chalk-soft">
                  {ROLES[role]}
                </span>
              </span>
              <ChevronDown
                aria-hidden="true"
                className="size-4 text-chalk-soft"
              />
            </>
          )}
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="flex items-center gap-3 px-1 pt-1">
            <Avatar name={user.name} size="md" />
            <div className="flex min-w-0 flex-col">
              <p className="truncate text-sm font-medium text-chalk">
                {user.name}
              </p>
              <p className="truncate text-xs text-chalk-muted">{ROLES[role]}</p>
            </div>
          </div>
          <DevRoleSwitch />
          <ul className="flex flex-col border-t border-hairline pt-2">
            <li>
              <button
                type="button"
                className={itemClasses}
                onClick={() => {
                  close()
                  soon()
                }}
              >
                <UserRound
                  aria-hidden="true"
                  className="size-4 text-chalk-muted"
                />
                Mon profil
              </button>
            </li>
            <li>
              <button
                type="button"
                className={itemClasses}
                onClick={() => {
                  close()
                  soon()
                }}
              >
                <Settings
                  aria-hidden="true"
                  className="size-4 text-chalk-muted"
                />
                Paramètres
              </button>
            </li>
            <li>
              <Link to="/" className={itemClasses} onClick={close}>
                <LogOut
                  aria-hidden="true"
                  className="size-4 text-chalk-muted"
                />
                Se déconnecter
              </Link>
            </li>
          </ul>
        </>
      )}
    </Popover>
  )
}
