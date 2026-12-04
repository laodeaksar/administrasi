import { Link, useRouterState } from '@tanstack/react-router'
import {
  BookOpen,
  FlaskConical,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserCheck,
  X,
} from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { USER_ROLE_LABELS } from '@/shared/constants/roles'
import type { AuthUser } from '@/shared/types/auth'
import { ThemeToggle } from './theme-toggle'

export interface AppShellNavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
}

export interface AppShellProps {
  children: ReactNode
  user?: AuthUser | null
  onLogout?: () => void
  isLoggingOut?: boolean
}

// Menu navigasi untuk halaman yang sudah tersedia sampai Tahap 3 (tanpa tautan mati)
function getAvailableNavItems(): AppShellNavItem[] {
  const items: AppShellNavItem[] = [
    {
      to: '/dasbor',
      label: 'Dasbor',
      icon: LayoutDashboard,
    },
    {
      to: '/pengaturan',
      label: 'Pengaturan',
      icon: Settings,
    },
    {
      to: '/ganti-kata-sandi',
      label: 'Ganti Kata Sandi',
      icon: KeyRound,
    },
  ]

  if (import.meta.env.DEV) {
    items.push({
      to: '/uji-komponen',
      label: 'Uji Komponen',
      icon: FlaskConical,
    })
  }

  return items
}

// Kerangka halaman utama setelah login (_app): header, sidebar desktop, drawer HP, info peran, logout, dan ThemeToggle
export function AppShell({ children, user, onLogout, isLoggingOut = false }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const navItems = getAvailableNavItems()

  // Menutup drawer HP saat tombol Escape ditekan
  useEffect(() => {
    if (!mobileMenuOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileMenuOpen])

  const renderNavLinks = () => (
    <nav aria-label="Navigasi utama" className="space-y-1 p-3">
      {navItems.map((item) => {
        const Icon = item.icon
        const isActive =
          item.to === '/pengaturan'
            ? pathname === '/pengaturan' || pathname.startsWith('/pengaturan/')
            : pathname === item.to
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => setMobileMenuOpen(false)}
            className={`flex min-h-11 items-center gap-3 rounded-field px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
              isActive
                ? 'bg-primary text-primary-content'
                : 'text-base-content/80 hover:bg-base-200 hover:text-base-content'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )

  const renderUserCard = () => {
    if (!user) return null
    const roleLabel = USER_ROLE_LABELS[user.role]
    const identifierText = user.role === 'siswa' ? `NISN ${user.nisn ?? '-'}` : user.email

    return (
      <div className="space-y-2.5 border-t border-base-300 p-3">
        <div className="space-y-1 px-1">
          <p className="truncate text-sm font-semibold text-base-content">{user.name}</p>
          <p className="truncate text-xs text-base-content/65">{identifierText}</p>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <Badge variant="primary" size="xs">
              {roleLabel}
            </Badge>
            {user.isHomeroomTeacher ? (
              <Badge variant="info" size="xs" icon={UserCheck}>
                Wali Kelas
              </Badge>
            ) : null}
          </div>
        </div>

        {onLogout ? (
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false)
              onLogout()
            }}
            disabled={isLoggingOut}
            className="btn btn-outline btn-sm min-h-10 w-full justify-start gap-2 border-base-300 text-base-content hover:border-error/40 hover:bg-error/10 hover:text-error"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{isLoggingOut ? 'Sedang keluar...' : 'Keluar'}</span>
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="flex min-h-svh flex-col bg-base-200 text-base-content lg:flex-row">
      {/* Sidebar tetap untuk layar desktop */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-base-300 bg-base-100 lg:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-base-300 px-4">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-field bg-primary text-primary-content">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="truncate text-base font-bold tracking-tight text-base-content">
            Kasiaar
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>

        {renderUserCard()}
      </aside>

      {/* Laci navigasi (drawer) khusus layar HP/tablet */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-30 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
        >
          <div
            className="fixed inset-0 bg-neutral/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-base-300 bg-base-100">
            <div className="flex h-14 items-center justify-between border-b border-base-300 px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-field bg-primary text-primary-content">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="text-base font-bold tracking-tight text-base-content">
                  Kasiaar
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="btn btn-ghost btn-sm btn-square text-base-content"
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>

            {renderUserCard()}

            <div className="border-t border-base-300 p-3">
              <ThemeToggle showLabel className="w-full justify-start" />
            </div>
          </aside>
        </div>
      ) : null}

      {/* Area header + konten utama */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-base-300 bg-base-100 px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="btn btn-ghost btn-square btn-sm min-h-10 min-w-10 text-base-content lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link
              to="/dasbor"
              className="flex items-center gap-2 text-base font-bold tracking-tight whitespace-nowrap text-base-content lg:hidden"
            >
              <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Kasiaar</span>
            </Link>

            <span className="hidden text-sm font-medium text-base-content/70 lg:inline">
              Administrasi Guru · Kurikulum Merdeka
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            {onLogout ? (
              <button
                type="button"
                onClick={onLogout}
                disabled={isLoggingOut}
                className="btn btn-ghost btn-sm min-h-9 gap-1.5 text-base-content/80 hover:text-error sm:inline-flex hidden"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            ) : null}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  )
}
