import { Link, Outlet } from 'react-router'

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold">
            <img src="/favicon.svg" alt="" className="size-7" />
            FightHub
          </Link>
          <span className="text-sm text-zinc-500">Phase 0 : mise en place</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
        <Outlet />
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <p className="mx-auto max-w-5xl px-4 py-4 text-sm text-zinc-500">
          FightHub · Tournois de kickboxing, boxe et MMA
        </p>
      </footer>
    </div>
  )
}
