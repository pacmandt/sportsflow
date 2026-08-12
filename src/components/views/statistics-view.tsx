'use client'
import { useEffect, useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  BarChart3, Trophy, Target, Hand, AlertTriangle, Clock, Medal, TrendingUp, Download,
} from 'lucide-react'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { api } from '@/lib/api'
import { exportToCsv } from '@/lib/csv'
import { PageHeader, StatCard, EmptyState } from '@/components/shared/ui-bits'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

const PIE_COLORS = ['#10b981', '#f59e0b', '#ef4444'] // emerald, amber, red — NO blue
const MEDAL_COLORS = ['text-amber-500', 'text-zinc-400', 'text-orange-700']

interface StatsData {
  ranking: Array<{
    athleteId: string; name: string; position: string | null
    jerseyNumber: number | null; matches: number; goals: number
    assists: number; yellowCards: number; redCards: number; minutesPlayed: number
  }>
  teamPerformance: { played: number; wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number }
  goalsEvolution: Array<{ label: string; goals: number; conceded: number }>
}

export function StatisticsView() {
  const [data, setData] = useState<StatsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [sortKey, setSortKey] = useState<keyof StatsData['ranking'][number]>('goals')

  useEffect(() => {
    api<StatsData>('/api/statistics').then(setData).finally(() => setLoading(false))
  }, [])

  const sortedRanking = useMemo(() => {
    if (!data) return []
    return [...data.ranking].sort((a, b) => (b[sortKey] as number) - (a[sortKey] as number))
  }, [data, sortKey])

  if (loading) {
    return (
      <div>
        <PageHeader title="Estatísticas" description="Desempenho da equipe e dos atletas." icon={<BarChart3 className="h-6 w-6" />} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
        <Skeleton className="mt-6 h-80" />
      </div>
    )
  }

  if (!data || data.teamPerformance.played === 0) {
    return (
      <div>
        <PageHeader title="Estatísticas" description="Desempenho da equipe e dos atletas." icon={<BarChart3 className="h-6 w-6" />} />
        <EmptyState icon={<BarChart3 className="h-6 w-6" />} title="Sem dados suficientes" description="Registre resultados de jogos para visualizar as estatísticas." />
      </div>
    )
  }

  const tp = data.teamPerformance
  const winRate = tp.played ? Math.round((tp.wins / tp.played) * 100) : 0
  const pieData = [
    { name: 'Vitórias', value: tp.wins },
    { name: 'Empates', value: tp.draws },
    { name: 'Derrotas', value: tp.losses },
  ]
  const topScorers = [...data.ranking].sort((a, b) => b.goals - a.goals || b.assists - a.assists).slice(0, 5)
  const maxGoals = Math.max(...data.ranking.map((r) => r.goals), 1)

  const sortColumns: { key: keyof StatsData['ranking'][number]; label: string }[] = [
    { key: 'matches', label: 'Jogos' },
    { key: 'goals', label: 'Gols' },
    { key: 'assists', label: 'Assist.' },
    { key: 'yellowCards', label: '🟨' },
    { key: 'redCards', label: '🟥' },
    { key: 'minutesPlayed', label: 'Min' },
  ]

  return (
    <div>
      <PageHeader title="Estatísticas" description="Desempenho da equipe e dos atletas." icon={<BarChart3 className="h-6 w-6" />} />

      <Tabs defaultValue="team">
        <TabsList>
          <TabsTrigger value="team">Equipe</TabsTrigger>
          <TabsTrigger value="scorers">Artilheiros</TabsTrigger>
          <TabsTrigger value="ranking">Ranking</TabsTrigger>
        </TabsList>

        {/* Equipe */}
        <TabsContent value="team" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Jogos" value={tp.played} icon={<Trophy className="h-5 w-5" />} hint="Disputados" />
            <StatCard label="Gols pró" value={tp.goalsFor} icon={<Target className="h-5 w-5" />} accent="chart-1" hint={`${(tp.goalsFor / Math.max(tp.played, 1)).toFixed(1)} por jogo`} />
            <StatCard label="Gols contra" value={tp.goalsAgainst} icon={<AlertTriangle className="h-5 w-5" />} accent="chart-3" hint={`${(tp.goalsAgainst / Math.max(tp.played, 1)).toFixed(1)} por jogo`} />
            <StatCard
              label="Saldo de gols"
              value={tp.goalsFor - tp.goalsAgainst > 0 ? `+${tp.goalsFor - tp.goalsAgainst}` : tp.goalsFor - tp.goalsAgainst}
              icon={<TrendingUp className="h-5 w-5" />}
              accent={tp.goalsFor - tp.goalsAgainst >= 0 ? 'chart-1' : 'chart-3'}
              hint={tp.goalsFor - tp.goalsAgainst >= 0 ? 'Saldo positivo' : 'Saldo negativo'}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* donut resultados */}
            <Card>
              <CardContent className="p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-semibold">Resultados</h3>
                  <Badge variant="outline" className="text-xs">{tp.played} jogos</Badge>
                </div>
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <ResponsiveContainer width={180} height={180}>
                      <PieChart>
                        <Pie data={pieData.some((p) => p.value > 0) ? pieData : [{ name: 'Sem jogos', value: 1 }]} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={pieData.some((p) => p.value > 0) ? 3 : 0}>
                          {(pieData.some((p) => p.value > 0) ? PIE_COLORS : ['#cbd5e1']).map((c, i) => <Cell key={i} fill={c} />)}
                        </Pie>
                        <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold">{winRate}%</span>
                      <span className="text-[10px] text-muted-foreground">aproveit.</span>
                    </div>
                  </div>
                  <div className="flex-1 space-y-2">
                    {pieData.map((p, i) => (
                      <div key={p.name} className="flex items-center justify-between gap-2 rounded-md px-2 py-1 hover:bg-muted/40">
                        <div className="flex items-center gap-2">
                          <span className="h-3 w-3 rounded-full" style={{ background: PIE_COLORS[i] }} />
                          <span className="text-sm font-medium">{p.name}</span>
                        </div>
                        <Badge variant="secondary" className="font-mono">{p.value}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                    <span>Taxa de vitórias</span>
                    <span className="font-medium text-foreground">{tp.wins}/{tp.played}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-500" style={{ width: `${winRate}%` }} />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* evolução de gols */}
            <Card>
              <CardContent className="p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-semibold">Evolução de gols</h3>
                  <div className="flex gap-3 text-xs">
                    <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Pró</span>
                    <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Contra</span>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={210}>
                  <LineChart data={data.goalsEvolution} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} interval={0} angle={-25} textAnchor="end" height={50} />
                    <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" allowDecimals={false} tickLine={false} axisLine={false} width={28} />
                    <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} cursor={{ stroke: 'var(--border)', strokeWidth: 1 }} />
                    <Line type="monotone" dataKey="goals" name="Gols pró" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3, fill: '#10b981' }} activeDot={{ r: 5 }} />
                    <Line type="monotone" dataKey="conceded" name="Gols contra" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 3, fill: '#ef4444' }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Artilheiros */}
        <TabsContent value="scorers" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {topScorers.slice(0, 3).map((s, i) => (
              <motion.div key={s.athleteId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                <Card className={cn('relative overflow-hidden', i === 0 && 'ring-2 ring-amber-400/40')}>
                  <div className={cn('absolute right-3 top-3', MEDAL_COLORS[i])}>
                    <Medal className="h-6 w-6" />
                  </div>
                  <CardContent className="p-5 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-2xl font-bold text-primary">
                      {s.name.charAt(0)}
                    </div>
                    <p className="mt-2 font-semibold">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.position || 'Atleta'}</p>
                    <div className="mt-3 text-4xl font-bold text-emerald-600">{s.goals}</div>
                    <p className="text-xs text-muted-foreground">gols · {s.assists} assistências</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          <Card>
            <CardContent className="p-5">
              <h3 className="mb-4 font-semibold">Gols por atleta</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={[...data.ranking].sort((a, b) => b.goals - a.goals).slice(0, 10).map((r) => ({ name: r.name.split(' ')[0], gols: r.goals }))} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" width={70} />
                  <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="gols" fill="#10b981" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Ranking */}
        <TabsContent value="ranking">
          <Card>
            <CardContent className="p-0">
              <div className="flex items-center justify-between gap-3 border-b p-4">
                <div>
                  <h3 className="font-semibold">Ranking completo</h3>
                  <p className="text-xs text-muted-foreground">Clique numa coluna para ordenar</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    exportToCsv(
                      'ranking-atletas',
                      ['Atleta', 'Posição', 'Jogos', 'Gols', 'Assistências', 'Amarelos', 'Vermelhos', 'Minutos'],
                      sortedRanking.map((r) => ({
                        name: r.name,
                        position: r.position || '',
                        matches: r.matches,
                        goals: r.goals,
                        assists: r.assists,
                        yellow: r.yellowCards,
                        red: r.redCards,
                        minutes: r.minutesPlayed,
                      })),
                      ['name', 'position', 'matches', 'goals', 'assists', 'yellow', 'red', 'minutes']
                    )
                  }
                >
                  <Download className="mr-2 h-4 w-4" /> Exportar CSV
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40">
                      <th className="p-3 text-left font-medium">#</th>
                      <th className="p-3 text-left font-medium">Atleta</th>
                      <th className="p-3 text-left font-medium">Posição</th>
                      {sortColumns.map((c) => (
                        <th key={c.key} className="p-3 text-center">
                          <button
                            onClick={() => setSortKey(c.key)}
                            className={cn('font-medium transition-colors hover:text-primary', sortKey === c.key && 'text-primary')}
                          >
                            {c.label}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sortedRanking.map((r, i) => (
                      <tr key={r.athleteId} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="p-3 font-bold text-muted-foreground">{i + 1}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{r.name.charAt(0)}</div>
                            <span className="font-medium">{r.name}</span>
                          </div>
                        </td>
                        <td className="p-3 text-muted-foreground">{r.position || '—'}</td>
                        <td className="p-3 text-center">{r.matches}</td>
                        <td className="p-3 text-center font-semibold text-emerald-600">{r.goals}</td>
                        <td className="p-3 text-center">{r.assists}</td>
                        <td className="p-3 text-center">{r.yellowCards > 0 && <span className="text-amber-500">🟨 {r.yellowCards}</span>}</td>
                        <td className="p-3 text-center">{r.redCards > 0 && <span className="text-rose-500">🟥 {r.redCards}</span>}</td>
                        <td className="p-3 text-center text-muted-foreground">{r.minutesPlayed}'</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
