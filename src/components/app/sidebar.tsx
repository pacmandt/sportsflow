'use client'
import {
  LayoutDashboard, Users, CalendarDays, Trophy, BarChart3,
  Bell, Settings, Goal, ChevronLeft, UserCircle, Wallet,
} from 'lucide-react'
import { useAppStore, type ViewKey } from '@/store/app-store'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import type { Role } from '@/types'

interface NavItem {
  key: ViewKey
  label: string
  icon: typeof LayoutDashboard
  roles?: Role[]
}

const navItems: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'athletes', label: 'Atletas', icon: Users, roles: ['admin', 'coach'] },
  { key: 'trainings', label: 'Treinos', icon: CalendarDays },
  { key: 'matches', label: 'Jogos', icon: Trophy },
  { key: 'statistics', label: 'Estatísticas', icon: BarChart3 },
  { key: 'finance', label: 'Financeiro', icon: Wallet, roles: ['admin', 'coach'] },
  { key: 'my-sports-profile', label: 'Meu Perfil Esportivo', icon: UserCircle, roles: ['athlete'] },
  { key: 'notifications', label: 'Notificações', icon: Bell },
  { key: 'settings', label: 'Configurações', icon: Settings },
]

export function Sidebar() {
  const { view, setView, user, activeTeam, sidebarOpen, setSidebarOpen } = useAppStore()

  const items = navItems.filter(
    (i) => !i.roles || (user && i.roles.includes(user.role))
  )

  return (
    <>
      {/* overlay mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed lg:sticky top-0 z-40 h-screen w-72 shrink-0 bg-sidebar text-sidebar-foreground',
          'flex flex-col transition-transform duration-300',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Logo / equipe */}
        <div className="flex items-center gap-3 p-5 border-b border-sidebar-border">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg">
            <Goal className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1" title={activeTeam?.name || 'Estrela'}>
            <p className="font-bold leading-tight" title={activeTeam?.name}>
              <span className="line-clamp-2">{activeTeam?.name || 'Estrela'}</span>
            </p>
            <p className="text-xs text-sidebar-foreground/60 truncate">
              {activeTeam?.sport || 'Gestão Esportiva'}
            </p>
          </div>
          <Button
            variant="ghost" size="icon"
            className="lg:hidden text-sidebar-foreground hover:bg-sidebar-accent"
            onClick={() => setSidebarOpen(false)}
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
        </div>

        {/* Navegação */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          <p className="px-3 pt-2 pb-1 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/40">
            Menu
          </p>
          {items.map((item) => {
            const active = view === item.key ||
              (item.key === 'athletes' && view === 'athlete-detail') ||
              (item.key === 'trainings' && view === 'training-detail') ||
              (item.key === 'matches' && view === 'match-detail') ||
              (item.key === 'settings' && (view === 'settings-team' || view === 'settings-users'))
            return (
              <button
                key={item.key}
                onClick={() => setView(item.key)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground'
                )}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* Rodapé — info do usuário */}
        {user && (
          <div className="border-t border-sidebar-border p-3">
            <div className="flex items-center gap-3 rounded-lg p-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sidebar-accent text-sm font-bold uppercase">
                {user.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-xs text-sidebar-foreground/50">
                  {user.email}
                </p>
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  )
}
