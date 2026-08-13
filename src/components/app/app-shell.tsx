'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAppStore } from '@/store/app-store'
import type { Profile, Team } from '@/types'
// Login desativado — modo desenvolvimento com banco local.
// Para reativar a autenticação, descomente o import e o gate abaixo.
// import { AuthScreen } from '@/components/app/auth-screen'
import { Sidebar } from '@/components/app/sidebar'
import { Header } from '@/components/app/header'
import { DashboardView } from '@/components/views/dashboard-view'
import { AthletesView } from '@/components/views/athletes-view'
import { TrainingsView } from '@/components/views/trainings-view'
import { MatchesView } from '@/components/views/matches-view'
import { StatisticsView } from '@/components/views/statistics-view'
import { NotificationsView } from '@/components/views/notifications-view'
import { SettingsView } from '@/components/views/settings-view'
import { SettingsTeamView } from '@/components/views/settings-team-view'
import { MySportsProfileView } from '@/components/views/my-sports-profile-view'
import { Loader2 } from 'lucide-react'

// Credenciais de demonstração (modo local com Prisma/SQLite).
// Troque para 'tecnico@clube.com' ou 'atleta1@clube.com' para testar outras roles.
const AUTO_LOGIN_EMAIL = 'admin@clube.com'
const AUTO_LOGIN_PASSWORD = '123456'

export function AppShell() {
  const [loading, setLoading] = useState(true)
  const { user, setUser, setActiveTeam, view } = useAppStore()

  useEffect(() => {
    ;(async () => {
      try {
        // 1. Tenta sessão existente (cookie já válido)
        const me = await api<{ profile: Profile | null; activeTeam: Team | null }>(
          '/api/auth/me'
        )
        if (me.profile) {
          setUser(me.profile)
          if (me.activeTeam) setActiveTeam(me.activeTeam)
          return
        }
        // 2. Sem sessão — faz login automático (modo desenvolvimento)
        const res = await api<{ profile: Profile; activeTeam: Team | null }>(
          '/api/auth/login',
          {
            method: 'POST',
            body: JSON.stringify({
              email: AUTO_LOGIN_EMAIL,
              password: AUTO_LOGIN_PASSWORD,
            }),
          }
        )
        setUser(res.profile)
        if (res.activeTeam) setActiveTeam(res.activeTeam)
      } catch {
        /* erro de rede ou backend indisponível */
      } finally {
        setLoading(false)
      }
    })()
  }, [setUser, setActiveTeam])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  // Gate de autenticação desativado — entra direto no dashboard.
  // Para reativar: if (!user) return <AuthScreen />
  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="font-semibold">Não foi possível carregar o dashboard.</p>
        <p className="text-sm text-muted-foreground">
          Verifique se o banco local foi inicializado com <code className="rounded bg-muted px-1.5 py-0.5">bun run seed</code>.
        </p>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-muted/30">
      <Sidebar />
      <div className="flex min-h-screen flex-1 flex-col lg:pl-0">
        <Header />
        <main className="flex-1 p-4 lg:p-6">
          <div className="mx-auto w-full max-w-7xl">
            {view === 'dashboard' && <DashboardView />}
            {view === 'athletes' && <AthletesView />}
            {view === 'trainings' && <TrainingsView />}
            {view === 'matches' && <MatchesView />}
            {view === 'statistics' && <StatisticsView />}
            {view === 'notifications' && <NotificationsView />}
            {view === 'settings' && <SettingsView />}
            {view === 'settings-team' && <SettingsTeamView />}
            {view === 'my-sports-profile' && <MySportsProfileView />}
          </div>
        </main>
        <footer className="mt-auto border-t bg-background px-6 py-4">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-xs sm:flex-row">
            <p className="font-medium text-foreground/80">
              Plataforma de Gestão Esportiva
            </p>
            <p className="text-muted-foreground">
              MVP · Supabase-ready · Feito com Next.js
            </p>
          </div>
        </footer>
      </div>
    </div>
  )
}
