'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAppStore } from '@/store/app-store'
import type { Profile, Team } from '@/types'
import { Splash } from '@/components/app/splash'
import { Sidebar } from '@/components/app/sidebar'
import { Header } from '@/components/app/header'
import { DashboardView } from '@/components/views/dashboard-view'
import { AthletesView } from '@/components/views/athletes-view'
import { TrainingsView } from '@/components/views/trainings-view'
import { MatchesView } from '@/components/views/matches-view'
import { StatisticsView } from '@/components/views/statistics-view'
import { FinanceView } from '@/components/views/finance-view'
import { NotificationsView } from '@/components/views/notifications-view'
import { SettingsView } from '@/components/views/settings-view'
import { SettingsTeamView } from '@/components/views/settings-team-view'
import { MySportsProfileView } from '@/components/views/my-sports-profile-view'
import { Loader2 } from 'lucide-react'

export function AppShell() {
  const [splashDone, setSplashDone] = useState(false)
  const [loading, setLoading] = useState(true)
  const { user, setUser, setActiveTeam, view } = useAppStore()

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const me = await api<{ profile: Profile | null; activeTeam: Team | null }>(
          '/api/auth/me'
        )
        if (cancelled) return
        if (me.profile) {
          setUser(me.profile)
          if (me.activeTeam) setActiveTeam(me.activeTeam)
        }
      } catch {
        /* ignore */
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [setUser, setActiveTeam])

  if (!splashDone) {
    return <Splash onDone={() => setSplashDone(true)} />
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="font-semibold">Não foi possível carregar os dados.</p>
        <p className="text-sm text-muted-foreground">
          Limpe o armazenamento do navegador e recarregue a página.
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
            {view === 'finance' && <FinanceView />}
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
              MVP · Dados locais (IndexedDB) · Demo
            </p>
          </div>
        </footer>
      </div>
    </div>
  )
}
