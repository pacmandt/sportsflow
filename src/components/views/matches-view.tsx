'use client'
import { useEffect, useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Trophy, Plus, Calendar, Clock, MapPin, Flag, Pencil, Trash2,
  Goal, Hand, AlertTriangle, Clock as ClockIcon, Shield, Target, Home, Plane,
  ChevronLeft, ChevronRight,
} from 'lucide-react'
import {
  format, parseISO, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isToday, addMonths, subMonths,
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { api } from '@/lib/api'
import { useAppStore } from '@/store/app-store'
import type { Match, MatchStatus, Athlete } from '@/types'
import { PageHeader, StatCard, EmptyState } from '@/components/shared/ui-bits'
import { MatchStatusBadge } from '@/components/shared/badges'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

export function MatchesView() {
  const { user } = useAppStore()
  const canManage = user?.role === 'admin' || user?.role === 'coach'

  const [matches, setMatches] = useState<Match[]>([])
  const [athletes, setAthletes] = useState<Athlete[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('scheduled')
  const [competitionFilter, setCompetitionFilter] = useState('all')
  const [matchMonth, setMatchMonth] = useState(new Date())

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Match | null>(null)
  const [form, setForm] = useState({ opponent: '', date: '', time: '16:00', location: '', competition: '' })
  const [saving, setSaving] = useState(false)

  const [detail, setDetail] = useState<Match | null>(null)
  const [resultForm, setResultForm] = useState({ teamScore: 0, opponentScore: 0 })
  const [statsForm, setStatsForm] = useState<Record<string, { minutesPlayed: number; goals: number; assists: number; yellowCards: number; redCards: number }>>({})
  const [savingResult, setSavingResult] = useState(false)
  const [savingStats, setSavingStats] = useState(false)

  const [deleteId, setDeleteId] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const [m, a] = await Promise.all([
        api<Match[]>('/api/matches'),
        api<Athlete[]>('/api/athletes'),
      ])
      setMatches(m)
      setAthletes(a)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // Abre o detalhe do jogo via busca global (evento customizado)
  useEffect(() => {
    const handler = async (e: Event) => {
      const id = (e as CustomEvent).detail as string
      try {
        const m = await api<Match>(`/api/matches/${id}`)
        openDetail(m)
      } catch {}
    }
    window.addEventListener('open-match', handler)
    return () => window.removeEventListener('open-match', handler)
  }, [])

  const competitions = useMemo(() => {
    const set = new Set<string>()
    matches.forEach((m) => { if (m.competition) set.add(m.competition) })
    return Array.from(set).sort()
  }, [matches])

  const filtered = useMemo(() => {
    let sorted = [...matches].sort((a, b) => +parseISO(b.date) - +parseISO(a.date))
    if (tab === 'scheduled') sorted = sorted.filter((m) => m.status === 'scheduled' || m.status === 'in_progress')
    else if (tab === 'finished') sorted = sorted.filter((m) => m.status === 'finished')
    if (competitionFilter !== 'all') sorted = sorted.filter((m) => m.competition === competitionFilter)
    return sorted
  }, [matches, tab, competitionFilter])

  const stats = useMemo(() => {
    const finished = matches.filter((m) => m.status === 'finished')
    const wins = finished.filter((m) => m.teamScore > m.opponentScore).length
    const draws = finished.filter((m) => m.teamScore === m.opponentScore).length
    const losses = finished.filter((m) => m.teamScore < m.opponentScore).length
    return { played: finished.length, wins, draws, losses }
  }, [matches])

  const openCreate = () => {
    setEditing(null)
    setForm({ opponent: '', date: format(new Date(), 'yyyy-MM-dd'), time: '16:00', location: '', competition: '' })
    setDialogOpen(true)
  }

  const openCreateForDate = (date: Date) => {
    setEditing(null)
    setForm({ opponent: '', date: format(date, 'yyyy-MM-dd'), time: '16:00', location: '', competition: '' })
    setDialogOpen(true)
  }

  const openEdit = (m: Match) => {
    setEditing(m)
    setForm({
      opponent: m.opponent,
      date: format(parseISO(m.date), 'yyyy-MM-dd'),
      time: m.time, location: m.location || '', competition: m.competition || '',
    })
    setDialogOpen(true)
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        opponent: form.opponent,
        date: form.date,
        time: form.time,
        location: form.location || null,
        competition: form.competition || null,
      }
      if (editing) {
        await api(`/api/matches/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) })
        toast.success('Jogo atualizado!')
      } else {
        await api('/api/matches', { method: 'POST', body: JSON.stringify(payload) })
        toast.success('Jogo criado e atletas notificados!')
      }
      setDialogOpen(false)
      load()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  const openDetail = (m: Match) => {
    setDetail(m)
    setResultForm({ teamScore: m.teamScore, opponentScore: m.opponentScore })
    const map: Record<string, any> = {}
    for (const a of athletes) {
      const s = m.statistics?.find((x) => x.athleteId === a.id)
      map[a.id] = s ? {
        minutesPlayed: s.minutesPlayed, goals: s.goals, assists: s.assists,
        yellowCards: s.yellowCards, redCards: s.redCards,
      } : { minutesPlayed: 0, goals: 0, assists: 0, yellowCards: 0, redCards: 0 }
    }
    setStatsForm(map)
  }

  const saveResult = async () => {
    if (!detail) return
    setSavingResult(true)
    try {
      await api(`/api/matches/${detail.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...resultForm, status: 'finished' }),
      })
      toast.success('Resultado registrado!')
      load()
      setDetail((d) => d ? { ...d, ...resultForm, status: 'finished' as MatchStatus } : null)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSavingResult(false)
    }
  }

  const saveStats = async () => {
    if (!detail) return
    setSavingStats(true)
    try {
      const list = Object.entries(statsForm).map(([athleteId, v]) => ({ athleteId, ...v }))
      await api(`/api/matches/${detail.id}/statistics`, {
        method: 'POST', body: JSON.stringify({ statistics: list }),
      })
      toast.success('Estatísticas salvas!')
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSavingStats(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    try {
      await api(`/api/matches/${deleteId}`, { method: 'DELETE' })
      toast.success('Jogo removido.')
      load()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setDeleteId(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="Jogos"
        description="Acompanhe a agenda e resultados da equipe."
        icon={<Trophy className="h-6 w-6" />}
        actions={canManage && <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Novo Jogo</Button>}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Jogos disputados" value={stats.played} icon={<Trophy className="h-5 w-5" />} />
        <StatCard label="Vitórias" value={stats.wins} icon={<Target className="h-5 w-5" />} accent="chart-1" />
        <StatCard label="Empates" value={stats.draws} icon={<Hand className="h-5 w-5" />} accent="chart-2" />
        <StatCard label="Derrotas" value={stats.losses} icon={<Flag className="h-5 w-5" />} accent="chart-3" />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="scheduled">Próximos</TabsTrigger>
            <TabsTrigger value="finished">Realizados</TabsTrigger>
            <TabsTrigger value="all">Todos</TabsTrigger>
            <TabsTrigger value="calendar"><Calendar className="mr-1.5 h-4 w-4" /> Calendário</TabsTrigger>
          </TabsList>
          {competitions.length > 0 && (
            <Select value={competitionFilter} onValueChange={setCompetitionFilter}>
              <SelectTrigger className="w-full sm:w-56"><SelectValue placeholder="Competição" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as competições</SelectItem>
                {competitions.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>
        <TabsContent value={tab}>
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-40" />)}</div>
          ) : filtered.length === 0 ? (
            <EmptyState icon={<Trophy className="h-6 w-6" />} title="Nenhum jogo encontrado" action={canManage && <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Criar jogo</Button>} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((m, i) => {
                const finished = m.status === 'finished'
                const result = finished ? (m.teamScore > m.opponentScore ? 'V' : m.teamScore === m.opponentScore ? 'E' : 'D') : null
                const resultColor = result === 'V' ? 'border-l-emerald-500' : result === 'E' ? 'border-l-amber-500' : result === 'D' ? 'border-l-rose-500' : ''
                const isHome = (m.location || '').toLowerCase().includes('estádio') || (m.location || '').toLowerCase().includes('central')
                return (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                    <Card className={cn('group relative cursor-pointer overflow-hidden border-l-4 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg', resultColor)} onClick={() => openDetail(m)}>
                      <div className="absolute right-0 top-0 h-16 w-16 -translate-y-6 translate-x-6 rounded-full bg-primary/5 transition-transform group-hover:scale-150" />
                      <CardContent className="relative p-5">
                        <div className="flex items-center justify-between">
                          <Badge variant="secondary" className="text-xs">{m.competition || 'Amistoso'}</Badge>
                          <div className="flex items-center gap-1.5">
                            {isHome && <span className="flex items-center gap-0.5 text-[10px] font-medium text-muted-foreground" title="Jogo em casa"><Home className="h-3 w-3" /> Casa</span>}
                            {!isHome && m.location && <span className="flex items-center gap-0.5 text-[10px] font-medium text-muted-foreground" title="Jogo fora"><Plane className="h-3 w-3" /> Fora</span>}
                            <MatchStatusBadge status={m.status} />
                          </div>
                        </div>
                        <div className="mt-5 flex items-center justify-center gap-5">
                          <div className="flex flex-col items-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary ring-2 ring-primary/20">E</div>
                            <span className="mt-1.5 text-xs font-medium">Equipe</span>
                          </div>
                          {finished ? (
                            <div className="flex flex-col items-center">
                              <div className="flex items-center gap-2">
                                <span className={cn('text-4xl font-extrabold tabular-nums', result === 'V' && 'text-emerald-600', result === 'D' && 'text-rose-600')}>{m.teamScore}</span>
                                <span className="text-lg font-bold text-muted-foreground">:</span>
                                <span className={cn('text-4xl font-extrabold tabular-nums', result === 'D' && 'text-emerald-600', result === 'V' && 'text-rose-600')}>{m.opponentScore}</span>
                              </div>
                              {result && (
                                <span className={cn('mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white', result === 'V' ? 'bg-emerald-500' : result === 'E' ? 'bg-amber-500' : 'bg-rose-500')}>
                                  {result === 'V' ? 'VITÓRIA' : result === 'E' ? 'EMPATE' : 'DERROTA'}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="flex flex-col items-center">
                              <span className="rounded-lg bg-muted px-3 py-1 text-sm font-bold text-muted-foreground">VS</span>
                              <span className="mt-1 text-[10px] text-muted-foreground">a confirmar</span>
                            </div>
                          )}
                          <div className="flex flex-col items-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-lg font-bold ring-2 ring-border">{m.opponent.charAt(0)}</div>
                            <span className="mt-1.5 max-w-[90px] truncate text-xs font-medium" title={m.opponent}>{m.opponent}</span>
                          </div>
                        </div>
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {format(parseISO(m.date), 'dd/MM', { locale: ptBR })}</span>
                          <span className="flex items-center gap-1 font-semibold text-foreground"><Clock className="h-3.5 w-3.5" /> {m.time}</span>
                          {m.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {m.location}</span>}
                        </div>
                        {canManage && (
                          <div className="mt-3 flex gap-2 border-t pt-3 opacity-0 transition-opacity group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
                            <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(m)}><Pencil className="mr-1.5 h-3.5 w-3.5" /> Editar</Button>
                            <Button variant="outline" size="sm" onClick={() => setDeleteId(m.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* Calendário de jogos */}
        <TabsContent value="calendar">
          <Card className="shadow-sm">
            <CardContent className="p-4 sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <button
                  onClick={() => setMatchMonth(subMonths(matchMonth, 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full border transition-colors hover:bg-muted"
                  title="Mês anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="text-center">
                  <h3 className="text-lg font-bold capitalize">{format(matchMonth, 'MMMM yyyy', { locale: ptBR })}</h3>
                  <p className="text-xs text-muted-foreground">
                    {matches.filter((m) => isSameMonth(parseISO(m.date), matchMonth)).length} jogo(s) no mês
                  </p>
                </div>
                <button
                  onClick={() => setMatchMonth(addMonths(matchMonth, 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full border transition-colors hover:bg-muted"
                  title="Próximo mês"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="mb-2 grid grid-cols-7 gap-1 text-center">
                {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((d) => (
                  <div key={d} className="py-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {(() => {
                  const start = startOfWeek(startOfMonth(matchMonth), { weekStartsOn: 1 })
                  const end = endOfWeek(endOfMonth(matchMonth), { weekStartsOn: 1 })
                  const days = eachDayOfInterval({ start, end })
                  const byDay: Record<string, Match[]> = {}
                  matches.forEach((m) => {
                    const key = format(parseISO(m.date), 'yyyy-MM-dd')
                    ;(byDay[key] ||= []).push(m)
                  })
                  return days.map((day) => {
                    const key = format(day, 'yyyy-MM-dd')
                    const dayMatches = (byDay[key] || []).sort((a, b) => a.time.localeCompare(b.time))
                    const inMonth = isSameMonth(day, matchMonth)
                    const today = isToday(day)
                    return (
                      <button
                        key={key}
                        onClick={() => dayMatches.length > 0 ? openDetail(dayMatches[0]) : canManage ? openCreateForDate(day) : undefined}
                        className={cn(
                          'relative flex h-[80px] flex-col rounded-lg border p-1.5 text-left transition-all sm:h-[96px]',
                          inMonth ? 'bg-card' : 'bg-muted/20 opacity-40',
                          today && 'border-primary bg-primary/5 ring-1 ring-primary/40',
                          !today && 'hover:border-primary hover:shadow-sm',
                          dayMatches.length > 0 && !today && 'border-primary/30'
                        )}
                      >
                        <span className={cn(
                          'flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                          today ? 'bg-primary text-primary-foreground' : inMonth ? 'text-foreground' : 'text-muted-foreground'
                        )}>{format(day, 'd')}</span>
                        <div className="mt-auto space-y-0.5 overflow-hidden">
                          {dayMatches.slice(0, 2).map((m) => (
                            <div key={m.id} className={cn(
                              'truncate rounded px-1 py-0.5 text-[10px] font-medium',
                              m.status === 'finished' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-primary/10 text-primary'
                            )}>
                              {m.time} {m.opponent}
                            </div>
                          ))}
                          {dayMatches.length > 2 && (
                            <div className="text-[10px] font-medium text-muted-foreground">+{dayMatches.length - 2} mais</div>
                          )}
                        </div>
                      </button>
                    )
                  })
                })()}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog criar/editar */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar jogo' : 'Novo jogo'}</DialogTitle>
            <DialogDescription>{editing ? 'Atualize os dados do jogo.' : 'Agende um novo confronto. Os atletas serão notificados.'}</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-2"><Label>Adversário *</Label><Input required value={form.opponent} onChange={(e) => setForm({ ...form, opponent: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Data *</Label><Input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div className="space-y-2"><Label>Horário *</Label><Input type="time" required value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></div>
              <div className="space-y-2"><Label>Local</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
              <div className="space-y-2"><Label>Competição</Label><Input value={form.competition} onChange={(e) => setForm({ ...form, competition: e.target.value })} /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Sheet detalhe */}
      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          {detail && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <MatchStatusBadge status={detail.status} />
                  {detail.competition && <Badge variant="outline">{detail.competition}</Badge>}
                </SheetTitle>
                <SheetDescription>{detail.opponent} · {format(parseISO(detail.date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })} às {detail.time}</SheetDescription>
              </SheetHeader>

              {/* placar */}
              <div className="mt-4 flex items-center justify-center gap-6 rounded-xl bg-muted/40 p-5">
                <div className="flex flex-col items-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">E</div>
                  <span className="mt-1.5 text-xs font-medium">Equipe</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-4xl font-bold">{detail.teamScore}</span>
                  <span className="text-2xl text-muted-foreground">×</span>
                  <span className="text-4xl font-bold">{detail.opponentScore}</span>
                </div>
                <div className="flex flex-col items-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-lg font-bold">{detail.opponent.charAt(0)}</div>
                  <span className="mt-1.5 max-w-[100px] truncate text-xs font-medium">{detail.opponent}</span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {detail.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {detail.location}</span>}
              </div>

              {/* Registrar resultado */}
              {canManage && detail.status !== 'finished' && (
                <div className="mt-6 rounded-lg border p-4">
                  <h4 className="mb-3 text-sm font-semibold">Registrar resultado</h4>
                  <div className="flex items-end gap-3">
                    <div className="flex-1 space-y-1.5">
                      <Label className="text-xs">Gols da equipe</Label>
                      <Input type="number" min={0} value={resultForm.teamScore} onChange={(e) => setResultForm({ ...resultForm, teamScore: Number(e.target.value) })} />
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <Label className="text-xs">Gols do adversário</Label>
                      <Input type="number" min={0} value={resultForm.opponentScore} onChange={(e) => setResultForm({ ...resultForm, opponentScore: Number(e.target.value) })} />
                    </div>
                    <Button onClick={saveResult} disabled={savingResult}>
                      {savingResult ? 'Salvando...' : 'Finalizar'}
                    </Button>
                  </div>
                </div>
              )}

              {/* Estatísticas da partida */}
              {canManage && detail.status === 'finished' && (
                <div className="mt-6">
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-sm font-semibold">Estatísticas da partida</h4>
                    <Button size="sm" onClick={saveStats} disabled={savingStats}>
                      {savingStats ? 'Salvando...' : 'Salvar estatísticas'}
                    </Button>
                  </div>
                  <div className="max-h-80 space-y-1.5 overflow-y-auto">
                    {athletes.map((a) => {
                      const s = statsForm[a.id] || { minutesPlayed: 0, goals: 0, assists: 0, yellowCards: 0, redCards: 0 }
                      return (
                        <div key={a.id} className="rounded-lg border p-2.5">
                          <div className="mb-2 flex items-center gap-2">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{a.profile?.name?.charAt(0)}</div>
                            <span className="text-sm font-medium">{a.profile?.name}</span>
                            <span className="ml-auto text-xs text-muted-foreground">{a.position}</span>
                          </div>
                          <div className="grid grid-cols-5 gap-1.5">
                            <StatInput label="Min" value={s.minutesPlayed} onChange={(v) => setStatsForm((p) => ({ ...p, [a.id]: { ...s, minutesPlayed: v } }))} />
                            <StatInput label="Gols" value={s.goals} onChange={(v) => setStatsForm((p) => ({ ...p, [a.id]: { ...s, goals: v } }))} accent="text-chart-2" />
                            <StatInput label="Assist" value={s.assists} onChange={(v) => setStatsForm((p) => ({ ...p, [a.id]: { ...s, assists: v } }))} accent="text-chart-3" />
                            <StatInput label="Amarelo" value={s.yellowCards} onChange={(v) => setStatsForm((p) => ({ ...p, [a.id]: { ...s, yellowCards: v } }))} accent="text-amber-500" />
                            <StatInput label="Verm." value={s.redCards} onChange={(v) => setStatsForm((p) => ({ ...p, [a.id]: { ...s, redCards: v } }))} accent="text-rose-500" />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Sumário (read) */}
              {!canManage && detail.status === 'finished' && detail.statistics && detail.statistics.length > 0 && (
                <div className="mt-6">
                  <h4 className="mb-2 text-sm font-semibold">Destaques da partida</h4>
                  <div className="space-y-1.5">
                    {detail.statistics.filter((s) => s.goals > 0 || s.assists > 0 || s.redCards > 0).map((s) => (
                      <div key={s.id} className="flex items-center justify-between rounded-lg border p-2 text-sm">
                        <span className="font-medium">{s.athlete?.profile?.name}</span>
                        <div className="flex gap-1.5">
                          {s.goals > 0 && <Badge variant="secondary" className="bg-chart-2/10 text-chart-2">{s.goals} ⚽</Badge>}
                          {s.assists > 0 && <Badge variant="secondary">{s.assists} 🅰️</Badge>}
                          {s.yellowCards > 0 && <Badge variant="secondary" className="bg-amber-100 text-amber-700">🟨</Badge>}
                          {s.redCards > 0 && <Badge variant="secondary" className="bg-rose-100 text-rose-700">🟥</Badge>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover jogo?</AlertDialogTitle>
            <AlertDialogDescription>O jogo e suas estatísticas serão removidos permanentemente.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function StatInput({ label, value, onChange, accent }: { label: string; value: number; onChange: (v: number) => void; accent?: string }) {
  return (
    <div>
      <Label className={cn('text-[10px] font-medium', accent || 'text-muted-foreground')}>{label}</Label>
      <Input type="number" min={0} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-8 px-2 text-sm" />
    </div>
  )
}
