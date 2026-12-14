import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { GITHUB_URL } from '../lib/constants'
import { AppIcon } from './ui'

const navClass = ({ isActive }) =>
  `rounded-full px-4 py-1.5 text-[14px] font-medium transition ${
    isActive ? 'bg-white text-ink shadow-[0_2px_8px_-2px_rgb(0_0_0/0.15)]' : 'text-ink-2 hover:text-ink'
  }`

function initials(name) {
  return (name || '?')
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}

function Background() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="blob animate-float left-[-10%] top-[-10%] h-[520px] w-[520px] bg-[#5ac8fa]" />
      <div className="blob animate-float right-[-8%] top-[10%] h-[460px] w-[460px] bg-[#bf5af2] [animation-delay:-6s]" />
      <div className="blob animate-float bottom-[-15%] left-[20%] h-[540px] w-[540px] bg-[#ff9fb2] [animation-delay:-12s]" />
      <div className="blob animate-float bottom-[0%] right-[10%] h-[380px] w-[380px] bg-[#64d2ff] opacity-40 [animation-delay:-3s]" />
    </div>
  )
}

export default function Layout() {
  const { user, profile, isManager, signOut } = useAuth()
  const navigate = useNavigate()
  const name = profile?.full_name || user?.email

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="relative min-h-screen flex flex-col">
      <Background />

      {/* The top bar only appears after login; login and sign-up have their own big icon and title. */}
      {user && (
      <header className="sticky top-0 z-20 px-4 pt-4">
        <div className="glass-strong mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 rounded-2xl px-4">
          <Link to="/" className="flex items-center gap-2.5">
            <AppIcon size="h-8 w-8" />
            <span className="text-[15px] font-semibold tracking-tight">AI Use-Case Tracker</span>
          </Link>

            <div className="flex items-center gap-3">
              <nav className="flex items-center gap-0.5 rounded-full bg-black/5 p-1">
                <NavLink to="/" end className={navClass}>
                  My use cases
                </NavLink>
                {isManager && (
                  <NavLink to="/review" className={navClass}>
                    Review
                  </NavLink>
                )}
                {isManager && (
                  <NavLink to="/dashboard" className={navClass}>
                    Dashboard
                  </NavLink>
                )}
              </nav>

              <div className="hidden items-center gap-2 md:flex">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[#d1d1d6] to-[#8e8e93] text-xs font-semibold text-white">
                  {initials(name)}
                </span>
                <div className="leading-tight">
                  <p className="max-w-[140px] truncate text-[13px] font-medium">{name}</p>
                  <p className="text-[11px] text-ink-2">{isManager ? 'Manager' : 'Employee'}</p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="rounded-full px-3 py-1.5 text-[13px] font-medium text-ink-2 transition hover:bg-black/5 hover:text-[#ff3b30]"
              >
                Log out
              </button>
            </div>
        </div>
      </header>
      )}

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
        <Outlet />
      </main>

      <footer className="px-4 pb-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between rounded-2xl px-4 py-3 text-[13px] text-ink-2">
          <span>AI Implementers Academy · AI Use-Case Tracker</span>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full glass px-3 py-1.5 font-medium text-ink transition hover:bg-white"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
            </svg>
            GitHub repository
          </a>
        </div>
      </footer>
    </div>
  )
}
