'use client'
import { useEffect, useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Users, Plus, Search, Pencil, Trash2, Ruler, Weight,
  Shirt, Cake, Mail, Goal, Hand, Clock, AlertTriangle, Activity, Eye,
} from 'lucide-react'
import { format, parseISO, differenceInYears } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { api } from '@/lib/api'
import { useAppStore } from '@/store/app-store'
import type { Athlete, PlayerStatistic } from '@/types'
import { PageHeader, StatCard, EmptyState, SectionCard } from '@/components/shared/ui-bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Tooltip, PieChart, Pie, Cell,
} from 'recharts'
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
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'

const POSITIONS = ['Goleiro', 'Zagueiro', 'Lateral', 'Volante', 'Meia', 'Atacante', 'Ponta']

// Cores para o donut de posições (paleta esportiva, sem azul/índigo)
const POSITION_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#14b8a6', '#84cc16', '#a855f7', '#06b6d4']

const emptyForm = {
  name: '', email: '', position: '', jerseyNumber: '', birthDate: '', height: '', weight: '',
}

export function AthletesView() {
  const { user } = useAppStore()
  const canManage = user?.role === 'admin' || user?.role === 'coach'

  const [athletes, setAthletes] = useState<Athlete[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [positionFilter, setPositionFilter] = useState('all')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Athlete | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const [deleteId, setDeleteId] = useState<string | null>(null)

  const [detail, setDetail] = useState<Athlete | null>(null)
  const [detailStats, setDetailStats] = useState<{ totals: any; stats: PlayerStatistic[] } | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (positionFilter !== 'all') params.set('position', positionFilter)
      const data = await api<Athlete[]>(`/api/athletes?${params}`)
      setAthletes(data)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [search, positionFilter])

  // Abre o detalhe do atleta via busca global (evento customizado)
  useEffect(() => {
    const handler = async (e: Event) => {
      const id = (e as CustomEvent).detail as string
      try {
        const a = await api<Athlete & { statistics: PlayerStatistic[] }>(`/api/athletes/${id}`)
        openDetail(a)
      } catch {}
    }
    window.addEventListener('open-athlete', handler)
    return () => window.removeEventListener('open-athlete', handler)
  }, [])

  const avgAge = useMemo(() => {
    const ages = athletes
      .map((a) => (a.birthDate ? differenceInYears(new Date(), parseISO(a.birthDate)) : null))
      .filter((x): x is number => x !== null)
    return ages.length ? Math.round(ages.reduce((s, x) => s + x, 0) / ages.length) : 0
  }, [athletes])

  const positionsCount = useMemo(
    () => new Set(athletes.map((a) => a.position).filter(Boolean)).size,
    [athletes]
  )

  const positionDistribution = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const p of POSITIONS) counts[p] = 0
    for (const a of athletes) {
      const pos = a.position || 'Outros'
      counts[pos] = (counts[pos] || 0) + 1
    }
    return Object.entries(counts)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({ name, value }))
  }, [athletes])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (a: Athlete) => {
    setEditing(a)
    setForm({
      name: a.profile?.name || '',
      email: a.profile?.email || '',
      position: a.position || '',
      jerseyNumber: a.jerseyNumber?.toString() || '',
      birthDate: a.birthDate ? format(parseISO(a.birthDate), 'yyyy-MM-dd') : '',
      height: a.height?.toString() || '',
      weight: a.weight?.toString() || '',
    })
    setDialogOpen(true)
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        name: form.name,
        email: form.email,
        position: form.position || null,
        jerseyNumber: form.jerseyNumber ? Number(form.jerseyNumber) : null,
        birthDate: form.birthDate || null,
        height: form.height ? Number(form.height) : null,
        weight: form.weight ? Number(form.weight) : null,
      }
      if (editing) {
        await api(`/api/athletes/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) })
        toast.success('Atleta atualizado!')
      } else {
        await api('/api/athletes', { method: 'POST', body: JSON.stringify(payload) })
        toast.success('Atleta cadastrado! Senha padrão: 123456')
      }
      setDialogOpen(false)
      load()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    try {
      await api(`/api/athletes/${deleteId}`, { method: 'DELETE' })
      toast.success('Atleta removido.')
      load()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setDeleteId(null)
    }
  }

  const openDetail = async (a: Athlete) => {
    setDetail(a)
    setDetailLoading(true)
    try {
      const res = await api<{ totals: any; stats: PlayerStatistic[] }>(
        `/api/statistics/athlete/${a.id}`
      )
      setDetailStats(res)
    } catch {
      setDetailStats(null)
    } finally {
      setDetailLoading(false)
    }
  }

  const imc = (a: Athlete) => {
    if (!a.height || !a.weight) return null
    // altura já está em metros (ex.: 1.78)
    return (a.weight / (a.height * a.height)).toFixed(1)
  }

  return (
    <div>
      <PageHeader
        title="Atletas"
        description="Gerencie o elenco da equipe."
        icon={<Users className="h-6 w-6" />}
        actions={canManage && (
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Novo Atleta</Button>
        )}
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <div className="grid gap-4 sm:grid-cols-3 lg:col-span-2">
          <StatCard label="Total de atletas" value={athletes.length} icon={<Users className="h-5 w-5" />} />
          <StatCard label="Idade média" value={`${avgAge} anos`} icon={<Cake className="h-5 w-5" />} accent="chart-2" />
          <StatCard label="Posições" value={positionsCount} icon={<Activity className="h-5 w-5" />} accent="chart-5" />
        </div>
        {athletes.length > 0 && (
          <Card className="shadow-sm">
            <CardContent className="flex items-center gap-3 p-4">
              <ResponsiveContainer width={90} height={90}>
                <PieChart>
                  <Pie data={positionDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={22} outerRadius={40} paddingAngle={2}>
                    {positionDistribution.map((_, i) => (
                      <Cell key={i} fill={POSITION_COLORS[i % POSITION_COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-muted-foreground">Distribuição por posição</p>
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5">
                  {positionDistribution.map((p, i) => (
                    <div key={p.name} className="flex items-center gap-1 text-[11px]">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: POSITION_COLORS[i % POSITION_COLORS.length] }} />
                      <span className="font-medium">{p.name}</span>
                      <span className="text-muted-foreground">{p.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Filtros */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={positionFilter} onValueChange={setPositionFilter}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Posição" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as posições</SelectItem>
            {POSITIONS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Lista */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-44" />)}
        </div>
      ) : athletes.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Nenhum atleta encontrado"
          description="Cadastre atletas ou ajuste os filtros."
          action={canManage && <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Cadastrar atleta</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {athletes.map((a, i) => (
            <motion.div key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <Card className="group relative cursor-pointer overflow-hidden border shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg" onClick={() => openDetail(a)}>
                <div className="absolute right-0 top-0 h-20 w-20 -translate-y-8 translate-x-8 rounded-full bg-primary/5 transition-transform group-hover:scale-150" />
                <CardContent className="relative p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12 border-2 border-primary/20 shadow-sm">
                        <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/5 text-primary font-bold">
                          {a.profile?.name?.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 font-semibold leading-tight">
                          <span className="truncate">{a.profile?.name}</span>
                          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" title="Ativo" />
                        </p>
                        <p className="text-xs text-muted-foreground">{a.position || 'Sem posição'}</p>
                      </div>
                    </div>
                    {a.jerseyNumber != null && (
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 font-bold text-primary ring-1 ring-primary/20">
                        {a.jerseyNumber}
                      </div>
                    )}
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-muted/40 px-1 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Idade</p>
                      <p className="text-base font-bold tabular-nums">{a.birthDate ? differenceInYears(new Date(), parseISO(a.birthDate)) : '—'}</p>
                    </div>
                    <div className="rounded-lg bg-muted/40 px-1 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Altura</p>
                      <p className="text-base font-bold tabular-nums">{a.height ? `${a.height}m` : '—'}</p>
                    </div>
                    <div className="rounded-lg bg-muted/40 px-1 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Peso</p>
                      <p className="text-base font-bold tabular-nums">{a.weight ? `${a.weight}kg` : '—'}</p>
                    </div>
                  </div>
                  {canManage ? (
                    <div className="mt-4 flex gap-2 border-t pt-3 opacity-0 transition-opacity group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(a)}>
                        <Pencil className="mr-1.5 h-3.5 w-3.5" /> Editar
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setDeleteId(a.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-4 flex items-center justify-center gap-1.5 border-t pt-3 text-xs text-muted-foreground">
                      <Eye className="h-3.5 w-3.5" /> Clique para ver perfil
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Dialog criar/editar */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar atleta' : 'Novo atleta'}</DialogTitle>
            <DialogDescription>
              {editing ? 'Atualize os dados do atleta.' : 'Preencha os dados do novo atleta. A senha padrão será 123456.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label>Nome completo *</Label>
                <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>E-mail *</Label>
                <Input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} disabled={!!editing} />
              </div>
              <div className="space-y-2">
                <Label>Posição</Label>
                <Select value={form.position} onValueChange={(v) => setForm({ ...form, position: v })}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>{POSITIONS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Número da camisa</Label>
                <Input type="number" min={0} value={form.jerseyNumber} onChange={(e) => setForm({ ...form, jerseyNumber: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Data de nascimento</Label>
                <Input type="date" value={form.birthDate} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Altura (cm)</Label>
                <Input type="number" step="0.01" value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Peso (kg)</Label>
                <Input type="number" step="0.1" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog detalhe */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary">{detail.profile?.name?.charAt(0)}</AvatarFallback>
                  </Avatar>
                  {detail.profile?.name}
                </DialogTitle>
                <DialogDescription className="flex items-center gap-2">
                  <Badge variant="secondary" className="bg-primary/10 text-primary">{detail.position || 'Sem posição'}</Badge>
                  {detail.jerseyNumber != null && <Badge variant="outline">#{detail.jerseyNumber}</Badge>}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {/* dados pessoais */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <InfoTile icon={<Mail className="h-4 w-4" />} label="E-mail" value={detail.profile?.email} />
                  <InfoTile icon={<Cake className="h-4 w-4" />} label="Idade" value={detail.birthDate ? `${differenceInYears(new Date(), parseISO(detail.birthDate))} anos` : '—'} />
                  <InfoTile icon={<Ruler className="h-4 w-4" />} label="Altura" value={detail.height ? `${detail.height} m` : '—'} />
                  <InfoTile icon={<Weight className="h-4 w-4" />} label="Peso" value={detail.weight ? `${detail.weight} kg` : '—'} />
                </div>
                {imc(detail) && (
                  <div className="rounded-lg bg-muted/40 p-3 text-center text-sm">
                    <span className="text-muted-foreground">IMC: </span>
                    <span className="font-semibold">{imc(detail)}</span>
                  </div>
                )}

                {/* estatísticas */}
                <div>
                  <h4 className="mb-2 text-sm font-semibold">Estatísticas</h4>
                  {detailLoading ? (
                    <Skeleton className="h-24" />
                  ) : detailStats ? (
                    <>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                        <MiniStat label="Jogos" value={detailStats.totals.matches} icon={<Shirt className="h-4 w-4" />} />
                        <MiniStat label="Gols" value={detailStats.totals.goals} icon={<Goal className="h-4 w-4" />} accent="text-chart-2" />
                        <MiniStat label="Assist." value={detailStats.totals.assists} icon={<Hand className="h-4 w-4" />} accent="text-chart-3" />
                        <MiniStat label="Amarelo" value={detailStats.totals.yellowCards} icon={<AlertTriangle className="h-4 w-4" />} accent="text-amber-500" />
                        <MiniStat label="Vermelho" value={detailStats.totals.redCards} icon={<AlertTriangle className="h-4 w-4" />} accent="text-rose-500" />
                        <MiniStat label="Minutos" value={detailStats.totals.minutesPlayed} icon={<Clock className="h-4 w-4" />} />
                      </div>
                      {detailStats.totals.matches > 0 && (
                        <div className="mt-4 rounded-xl border bg-muted/20 p-4">
                          <h5 className="mb-2 text-center text-sm font-semibold">Desempenho geral</h5>
                          <ResponsiveContainer width="100%" height={240}>
                            <RadarChart data={radarData(detailStats.totals)} outerRadius={75}>
                              <PolarGrid stroke="var(--border)" />
                              <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                              <Radar dataKey="value" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.35} strokeWidth={2} />
                              <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} formatter={(v: any) => [`${v}/100`, 'Pontuação']} />
                            </RadarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">Sem estatísticas registradas.</p>
                  )}
                </div>

                {/* histórico */}
                {detailStats && detailStats.stats.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-sm font-semibold">Últimas partidas</h4>
                    <div className="max-h-48 space-y-1.5 overflow-y-auto">
                      {detailStats.stats.slice(0, 8).map((s) => (
                        <div key={s.id} className="flex items-center justify-between rounded-md border p-2 text-sm">
                          <div>
                            <p className="font-medium">vs {s.match?.opponent}</p>
                            <p className="text-xs text-muted-foreground">{format(parseISO(s.match?.date || s.createdAt), 'dd/MM/yyyy', { locale: ptBR })}</p>
                          </div>
                          <div className="flex gap-2 text-xs">
                            {s.goals > 0 && <Badge variant="secondary" className="bg-chart-2/10 text-chart-2">{s.goals} ⚽</Badge>}
                            {s.assists > 0 && <Badge variant="secondary">{s.assists} 🅰️</Badge>}
                            {s.yellowCards > 0 && <Badge variant="secondary" className="bg-amber-100 text-amber-700">🟨</Badge>}
                            {s.redCards > 0 && <Badge variant="secondary" className="bg-rose-100 text-rose-700">🟥</Badge>}
                            <span className="text-muted-foreground">{s.minutesPlayed}'</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover atleta?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O atleta e seu usuário serão removidos permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function InfoTile({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) {
  return (
    <div className="rounded-lg border p-2.5">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">{icon}{label}</div>
      <p className="mt-1 truncate text-sm font-medium" title={value || ''}>{value || '—'}</p>
    </div>
  )
}

function MiniStat({ label, value, icon, accent }: { label: string; value: number; icon: React.ReactNode; accent?: string }) {
  return (
    <div className="rounded-lg bg-muted/40 p-2 text-center">
      <div className={`mx-auto mb-1 ${accent || 'text-muted-foreground'}`}>{icon}</div>
      <p className="text-lg font-bold leading-none">{value}</p>
      <p className="mt-1 text-[10px] text-muted-foreground">{label}</p>
    </div>
  )
}

/** Calcula dados normalizados (0-100) para o radar chart de desempenho. */
function radarData(totals: {
  matches: number; goals: number; assists: number
  yellowCards: number; redCards: number; minutesPlayed: number
}) {
  const cap = (v: number, max: number) => Math.round(Math.min((v / max) * 100, 100))
  const games = Math.max(totals.matches, 1)
  const discipline = Math.max(0, 100 - (totals.yellowCards * 8 + totals.redCards * 25))
  const productivity = cap((totals.goals + totals.assists) / games, 1.5)
  return [
    { metric: 'Gols', value: cap(totals.goals, 10) },
    { metric: 'Assist.', value: cap(totals.assists, 10) },
    { metric: 'Minutos', value: cap(totals.minutesPlayed, 900) },
    { metric: 'Jogos', value: cap(totals.matches, 20) },
    { metric: 'Disciplina', value: discipline },
    { metric: 'Produtiv.', value: productivity },
  ]
}
