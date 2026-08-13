'use client'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Trophy, CalendarDays, Users, TrendingUp, Clock, MapPin,
  Activity, Target, ChevronRight, Flame,
} from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { api } from '@/lib/api'
import { useAppStore } from '@/store/app-store'
import type { DashboardData } from '@/types'
import { PageHeader, StatCard, SectionCard, EmptyState } from '@/components/shared/ui-bits'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { MatchStatusBadge } from '@/components/shared/badges'

export function DashboardView() {
  const { user, setView } = useAppStore()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<DashboardData>('/api/dashboard')
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  if (loading || !data) {
    return (
      <div>
        <PageHeader title="Dashboard" description="Visão geral da sua equipe." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    )
  }

  const winRate = data.matchesPlayed
    ? Math.round((data.wins / data.matchesPlayed) * 100)
    : 0

  return (
    <div>
      <PageHeader
        title={`Olá, ${user?.name.split(' ')[0]}!`}
        description="Acompanhe os próximos compromissos e o desempenho da equipe."
        icon={<Activity className="h-6 w-6" />}
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}>
          <StatCard label="Atletas" value={data.athletesCount} icon={<Users className="h-5 w-5" />} hint="No elenco atual" />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <StatCard label="Jogos disputados" value={data.matchesPlayed} icon={<Trophy className="h-5 w-5" />} accent="chart-2" hint={`${data.wins}V · ${data.draws}E · ${data.losses}D`} />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <StatCard label="Aproveitamento" value={`${winRate}%`} icon={<TrendingUp className="h-5 w-5" />} accent="chart-3" hint="Taxa de vitórias" />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <StatCard label="Próximos treinos" value={data.upcomingTrainings.length} icon={<CalendarDays className="h-5 w-5" />} accent="chart-5" hint="Agendados" />
        </motion.div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {/* Próximo jogo */}
        <SectionCard title="Próximo jogo" description="O confronto mais próximo" actions={<Button variant="ghost" size="sm" onClick={() => setView('matches')}>Ver jogos <ChevronRight className="h-4 w-4" /></Button>}>
          {data.nextMatch ? (
            <div className="text-center">
              <Badge variant="secondary" className="mb-3 bg-primary/10 text-primary">
                {data.nextMatch.competition || 'Amistoso'}
              </Badge>
              <div className="flex items-center justify-center gap-4">
                <div className="flex flex-col items-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
                    {user?.name?.charAt(0) || 'E'}
                  </div>
                  <span className="mt-2 text-sm font-medium">Sua equipe</span>
                </div>
                <span className="text-2xl font-bold text-muted-foreground">×</span>
                <div className="flex flex-col items-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-lg font-bold">
                    {data.nextMatch.opponent.charAt(0)}
                  </div>
                  <span className="mt-2 text-sm font-medium">{data.nextMatch.opponent}</span>
                </div>
              </div>
              <div className="mt-4 space-y-1 text-sm text-muted-foreground">
                <p className="flex items-center justify-center gap-1.5">
                  <CalendarDays className="h-4 w-4" />
                  {format(parseISO(data.nextMatch.date), "EEEE, dd 'de' MMMM", { locale: ptBR })}
                </p>
                <p className="flex items-center justify-center gap-1.5">
                  <Clock className="h-4 w-4" /> {data.nextMatch.time}
                </p>
                {data.nextMatch.location && (
                  <p className="flex items-center justify-center gap-1.5">
                    <MapPin className="h-4 w-4" /> {data.nextMatch.location}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <EmptyState icon={<Trophy className="h-5 w-5" />} title="Nenhum jogo agendado" description="Os próximos jogos aparecerão aqui." />
          )}
        </SectionCard>

        {/* Próximo treino */}
        <SectionCard title="Próximo treino" description="Agenda de treinamento" actions={<Button variant="ghost" size="sm" onClick={() => setView('trainings')}>Ver treinos <ChevronRight className="h-4 w-4" /></Button>}>
          {data.nextTraining ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <CalendarDays className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold">{data.nextTraining.title}</p>
                  {data.nextTraining.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{data.nextTraining.description}</p>
                  )}
                </div>
              </div>
              <div className="space-y-2 rounded-lg bg-muted/40 p-3 text-sm">
                <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-muted-foreground" /> {format(parseISO(data.nextTraining.date), "EEE, dd 'de' MMM", { locale: ptBR })}</p>
                <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-muted-foreground" /> {data.nextTraining.startTime} — {data.nextTraining.endTime}</p>
                {data.nextTraining.location && (
                  <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" /> {data.nextTraining.location}</p>
                )}
              </div>
            </div>
          ) : (
            <EmptyState icon={<CalendarDays className="h-5 w-5" />} title="Sem treinos agendados" />
          )}
        </SectionCard>

        {/* Últimos resultados */}
        <SectionCard title="Últimos resultados" description="Desempenho recente">
          {data.recentResults.length > 0 ? (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {data.recentResults.map((r) => {
                const result = r.teamScore > r.opponentScore ? 'V' : r.teamScore === r.opponentScore ? 'E' : 'D'
                const color = result === 'V' ? 'bg-emerald-500' : result === 'E' ? 'bg-amber-500' : 'bg-rose-500'
                return (
                  <div key={r.id} className="flex items-center justify-between rounded-lg border p-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className={`flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold text-white ${color}`}>
                        {result}
                      </span>
                      <div>
                        <p className="text-sm font-medium">vs {r.opponent}</p>
                        <p className="text-xs text-muted-foreground">{format(parseISO(r.date), "dd/MM/yyyy", { locale: ptBR })}</p>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold">{r.teamScore} - {r.opponentScore}</span>
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState icon={<Trophy className="h-5 w-5" />} title="Nenhum resultado ainda" />
          )}
        </SectionCard>
      </div>

      {/* Próximos compromissos */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <SectionCard title="Próximos jogos" description="Agenda de confrontos">
          {data.upcomingMatches.length > 0 ? (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {data.upcomingMatches.slice(0, 5).map((m) => (
                <button key={m.id} onClick={() => setView('matches')} className="flex w-full items-center justify-between rounded-lg border p-3 text-left transition-all hover:border-primary hover:bg-primary/5 hover:shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted font-bold text-sm ring-1 ring-border">{m.opponent.charAt(0)}</div>
                    <div>
                      <p className="text-sm font-medium">vs {m.opponent}</p>
                      <p className="text-xs text-muted-foreground">{format(parseISO(m.date), "dd/MM", { locale: ptBR })} · <span className="font-semibold text-foreground">{m.time}</span></p>
                    </div>
                  </div>
                  <MatchStatusBadge status={m.status} />
                </button>
              ))}
            </div>
          ) : (
            <EmptyState icon={<Trophy className="h-5 w-5" />} title="Sem jogos agendados" />
          )}
        </SectionCard>

        <SectionCard title="Próximos treinos" description="Agenda de treinamentos">
          {data.upcomingTrainings.length > 0 ? (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {data.upcomingTrainings.slice(0, 5).map((t) => (
                <button key={t.id} onClick={() => setView('trainings')} className="flex w-full items-center justify-between rounded-lg border p-3 text-left transition-all hover:border-primary hover:bg-primary/5 hover:shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><CalendarDays className="h-4 w-4" /></div>
                    <div>
                      <p className="text-sm font-medium">{t.title}</p>
                      <p className="text-xs text-muted-foreground">{format(parseISO(t.date), "dd/MM", { locale: ptBR })} · {t.startTime}</p>
                    </div>
                  </div>
                  {t.location && <Badge variant="outline" className="text-xs">{t.location}</Badge>}
                </button>
              ))}
            </div>
          ) : (
            <EmptyState icon={<CalendarDays className="h-5 w-5" />} title="Sem treinos agendados" />
          )}
        </SectionCard>
      </div>
    </div>
  )
}
