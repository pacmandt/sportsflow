'use client'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  User, Goal, Hand, Clock, AlertTriangle, Shirt, CalendarDays,
  Trophy, TrendingUp, CheckCircle2, XCircle, CalendarX2, Activity,
} from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { api } from '@/lib/api'
import { useAppStore } from '@/store/app-store'
import type { Athlete, PlayerStatistic, Training, Match } from '@/types'
import { PageHeader, StatCard, SectionCard, EmptyState } from '@/components/shared/ui-bits'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { MatchStatusBadge } from '@/components/shared/badges'
import { cn } from '@/lib/utils'

interface MyData {
  athlete: Athlete | null
  stats: { totals: any; stats: PlayerStatistic[] } | null
}

export function MySportsProfileView() {
  const { user, setView } = useAppStore()
  const [data, setData] = useState<MyData>({ athlete: null, stats: null })
  const [loading, setLoading] = useState(true)
  const [trainings, setTrainings] = useState<Training[]>([])
  const [matches, setMatches] = useState<Match[]>([])

  useEffect(() => {
    ;(async () => {
      try {
        // busca atletas da equipe e encontra o do usuário logado
        const athletes = await api<Athlete[]>('/api/athletes')
        const me = athletes.find((a) => a.profileId === user?.id) || null
        let stats: MyData['stats'] = null
        if (me) {
          stats = await api<{ totals: any; stats: PlayerStatistic[] }>(
            `/api/statistics/athlete/${me.id}`
          )
        }
        setData({ athlete: me, stats })
        const [tr, ma] = await Promise.all([
          api<Training[]>('/api/trainings'),
          api<Match[]>('/api/matches'),
        ])
        setTrainings(tr)
        setMatches(ma)
      } catch {
        /* ignore */
      } finally {
        setLoading(false)
      }
    })()
  }, [user?.id])

  if (loading) {
    return (
      <div>
        <PageHeader title="Meu perfil esportivo" description="Suas informações como atleta." icon={<User className="h-6 w-6" />} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="mt-6 h-64" />
      </div>
    )
  }

  if (!data.athlete) {
    return (
      <div>
        <PageHeader title="Meu perfil esportivo" description="Suas informações como atleta." icon={<User className="h-6 w-6" />} />
        <EmptyState
          icon={<User className="h-6 w-6" />}
          title="Você ainda não está cadastrado como atleta"
          description="Peça ao técnico ou administrador para vincular seu perfil a uma equipe."
        />
      </div>
    )
  }

  const a = data.athlete
  const totals = data.stats?.totals
  const myTrainings = trainings
    .filter((t) => parseISO(t.date) >= new Date())
    .sort((x, y) => +parseISO(x.date) - +parseISO(y.date))
    .slice(0, 4)
  const myMatches = matches
    .filter((m) => parseISO(m.date) >= new Date() && m.status === 'scheduled')
    .sort((x, y) => +parseISO(x.date) - +parseISO(y.date))
    .slice(0, 4)
  const recentStats = (data.stats?.stats || []).slice(0, 5)

  return (
    <div>
      <PageHeader
        title="Meu perfil esportivo"
        description="Acompanhe seus dados, estatísticas e agenda."
        icon={<User className="h-6 w-6" />}
      />

      {/* Cartão de identificação */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="overflow-hidden shadow-sm">
          <div className="relative h-28 overflow-hidden bg-gradient-to-br from-primary/20 via-primary/10 to-primary/5">
            <div className="absolute inset-0 pitch-pattern opacity-60" />
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary/20 blur-2xl" />
            <div className="absolute right-4 top-4">
              <Badge className="bg-primary/90 text-primary-foreground shadow-sm">{a.team?.sport || 'Futebol'}</Badge>
            </div>
          </div>
          <CardContent className="p-5">
            <div className="-mt-16 flex flex-col items-start gap-4 sm:flex-row sm:items-end">
              <Avatar className="h-20 w-20 border-4 border-background shadow-lg">
                <AvatarFallback className="bg-gradient-to-br from-primary to-primary/70 text-2xl font-bold text-primary-foreground">
                  {user?.name?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 pb-1">
                <h2 className="text-xl font-bold">{user?.name}</h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {a.position && <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">{a.position}</span>}
                  {a.jerseyNumber != null && <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 px-2.5 py-0.5 text-xs font-semibold text-primary">Camisa #{a.jerseyNumber}</span>}
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Ativo
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Estatísticas totais */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Jogos disputados" value={totals?.matches || 0} icon={<Shirt className="h-5 w-5" />} hint="Partidas com registro" />
        <StatCard label="Gols marcados" value={totals?.goals || 0} icon={<Goal className="h-5 w-5" />} accent="chart-1" hint="Na carreira" />
        <StatCard label="Assistências" value={totals?.assists || 0} icon={<Hand className="h-5 w-5" />} accent="chart-2" />
        <StatCard label="Minutos jogados" value={totals?.minutesPlayed || 0} icon={<Clock className="h-5 w-5" />} accent="chart-5" hint="Total em campo" />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <StatCard label="Cartões amarelos" value={totals?.yellowCards || 0} icon={<AlertTriangle className="h-5 w-5" />} accent="chart-2" />
        <StatCard label="Cartões vermelhos" value={totals?.redCards || 0} icon={<AlertTriangle className="h-5 w-5" />} accent="chart-3" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {/* Próximos compromissos */}
        <SectionCard title="Meus próximos compromissos" description="Treinos e jogos agendados">
          <div className="space-y-3">
            {myTrainings.length === 0 && myMatches.length === 0 ? (
              <EmptyState icon={<CalendarX2 className="h-5 w-5" />} title="Sem compromissos" />
            ) : (
              <>
                {myTrainings.map((t) => (
                  <div key={t.id} className="flex items-center gap-3 rounded-lg border p-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <CalendarDays className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{t.title}</p>
                      <p className="text-xs text-muted-foreground">Treino · {format(parseISO(t.date), "dd/MM", { locale: ptBR })} às {t.startTime}</p>
                    </div>
                  </div>
                ))}
                {myMatches.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 rounded-lg border p-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-chart-2/10 text-chart-2">
                      <Trophy className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">vs {m.opponent}</p>
                      <p className="text-xs text-muted-foreground">Jogo · {format(parseISO(m.date), "dd/MM", { locale: ptBR })} às {m.time}</p>
                    </div>
                    <MatchStatusBadge status={m.status} />
                  </div>
                ))}
              </>
            )}
          </div>
        </SectionCard>

        {/* Últimas partidas */}
        <SectionCard title="Minhas últimas partidas" description="Estatísticas por jogo">
          {recentStats.length === 0 ? (
            <EmptyState icon={<Activity className="h-5 w-5" />} title="Sem partidas registradas" />
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {recentStats.map((s) => {
                const m = s.match
                const result = m ? (m.teamScore > m.opponentScore ? 'V' : m.teamScore === m.opponentScore ? 'E' : 'D') : null
                const dotColor = result === 'V' ? 'bg-emerald-500' : result === 'E' ? 'bg-amber-500' : 'bg-rose-500'
                return (
                <div key={s.id} className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/30">
                  <div className="flex items-center gap-2.5">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotColor}`} title={result === 'V' ? 'Vitória' : result === 'E' ? 'Empate' : 'Derrota'} />
                    <div>
                      <p className="text-sm font-medium">vs {s.match?.opponent}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(parseISO(s.match?.date || s.createdAt), "dd/MM/yyyy", { locale: ptBR })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {s.goals > 0 && <Badge variant="secondary" className="bg-chart-1/10 text-chart-1">{s.goals} ⚽</Badge>}
                    {s.assists > 0 && <Badge variant="secondary" className="bg-chart-2/10 text-chart-2">{s.assists} 🅰️</Badge>}
                    {s.yellowCards > 0 && <Badge variant="secondary" className="bg-amber-100 text-amber-700">🟨</Badge>}
                    {s.redCards > 0 && <Badge variant="secondary" className="bg-rose-100 text-rose-700">🟥</Badge>}
                    <span className="ml-1 text-xs text-muted-foreground">{s.minutesPlayed}'</span>
                  </div>
                </div>
                )
              })}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  )
}
