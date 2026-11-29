import { Building2, ChevronDown, LogOut, UserRound } from 'lucide-react'
import { Link } from 'react-router'
import { useCurrentUser, useLogout } from '../../features/auth/useAuth'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'
import { Popover } from '../ui/Popover'
import { Spinner } from '../ui/Spinner'

const itemClasses =
  'flex h-10 w-full cursor-pointer items-center gap-3 rounded-sm px-3 text-left text-sm text-chalk transition-colors duration-(--duration-fast) hover:bg-chalk/10 disabled:cursor-wait disabled:opacity-60'

/**
 * Account menu: who is signed in (name, role, club), profile and sign out.
 * The panel grows out of the avatar capsule.
 *
 * @param {{ compact?: boolean }} props compact: avatar only (phones)
 */
export function UserMenu({ compact = false }) {
  const user = useCurrentUser()
  const logout = useLogout()

  if (!user) return null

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
                  {user.role_label}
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
              <p className="truncate text-xs text-chalk-muted">
                {user.role_label}
              </p>
            </div>
          </div>
          {user.club && (
            <p className="glass-inset flex items-center gap-2.5 px-3 py-2.5 text-sm text-chalk">
              <Building2
                aria-hidden="true"
                className="size-4 shrink-0 text-chalk-muted"
              />
              <span className="min-w-0 truncate">
                {user.club.name}
                <span className="text-chalk-muted">, {user.club.city}</span>
              </span>
            </p>
          )}
          <ul className="flex flex-col border-t border-hairline pt-2">
            <li>
              <Link to="/app/profil" className={itemClasses} onClick={close}>
                <UserRound
                  aria-hidden="true"
                  className="size-4 text-chalk-muted"
                />
                Profil
              </Link>
            </li>
            <li>
              <button
                type="button"
                className={itemClasses}
                disabled={logout.isPending}
                onClick={() => logout.mutate()}
              >
                {logout.isPending ? (
                  <Spinner size="sm" className="text-chalk-muted" />
                ) : (
                  <LogOut
                    aria-hidden="true"
                    className="size-4 text-chalk-muted"
                  />
                )}
                Se déconnecter
              </button>
            </li>
          </ul>
        </>
      )}
    </Popover>
  )
}
