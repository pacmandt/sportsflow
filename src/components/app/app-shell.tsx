'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAppStore } from '@/store/app-store'
import type { Profile, Team } from '@/types'
import { AuthScreen } from '@/components/app/auth-screen'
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

export function AppShell() {
  const [loading, setLoading] = useState(true)
  const { user, setUser, setActiveTeam, view } = useAppStore()

  useEffect(() => {
    ;(async () => {
      try {
        const res = await api<{ profile: Profile | null; activeTeam: Team | null }>(
          '/api/auth/me'
        )
        if (res.profile) {
          setUser(res.profile)
          if (res.activeTeam) setActiveTeam(res.activeTeam)
        }
      } catch {
        /* not logged in */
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

  if (!user) return <AuthScreen />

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
