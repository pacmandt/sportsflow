'use client'
import { useEffect, useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  CalendarDays, Plus, Clock, MapPin, ChevronLeft, ChevronRight,
  Users, Check, X, AlertCircle, Pencil, Trash2, List, Calendar,
} from 'lucide-react'
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths,
  parseISO, isToday,
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { api } from '@/lib/api'
import { useAppStore } from '@/store/app-store'
import type { Training, Athlete, AttendanceStatus } from '@/types'
import { PageHeader, StatCard, EmptyState, SectionCard } from '@/components/shared/ui-bits'
import { AttendanceBadge } from '@/components/shared/badges'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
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

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const STATUS_OPTIONS: { value: AttendanceStatus; label: string; cls: string }[] = [
  { value: 'present', label: 'Presente', cls: 'bg-emerald-500 text-white' },
  { value: 'absent', label: 'Ausente', cls: 'bg-rose-500 text-white' },
  { value: 'justified', label: 'Justificado', cls: 'bg-amber-500 text-white' },
]

export function TrainingsView() {
  const { user } = useAppStore()
  const canManage = user?.role === 'admin' || user?.role === 'coach'

  const [trainings, setTrainings] = useState<Training[]>([])
  const [athletes, setAthletes] = useState<Athlete[]>([])
  const [loading, setLoading] = useState(true)
  const [month, setMonth] = useState(new Date())
  const [tab, setTab] = useState('calendar')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Training | null>(null)
  const [form, setForm] = useState({ title: '', description: '', date: '', startTime: '18:00', endTime: '19:30', location: '' })
  const [saving, setSaving] = useState(false)

  const [detail, setDetail] = useState<Training | null>(null)
  const [attendance, setAttendance] = useState<Record<string, AttendanceStatus>>({})
  const [savingAttendance, setSavingAttendance] = useState(false)

  const [deleteId, setDeleteId] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const monthStr = format(month, 'yyyy-MM')
      const [t, a] = await Promise.all([
        api<Training[]>(`/api/trainings?month=${monthStr}`),
        api<Athlete[]>('/api/athletes'),
      ])
      setTrainings(t)
      setAthletes(a)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [month])

  // Abre o detalhe do treino via busca global (evento customizado)
  useEffect(() => {
    const handler = async (e: Event) => {
      const id = (e as CustomEvent).detail as string
      try {
        const t = await api<Training>(`/api/trainings/${id}`)
        openDetail(t)
      } catch {}
    }
    window.addEventListener('open-training', handler)
    return () => window.removeEventListener('open-training', handler)
  }, [])

  // dias do calendário
  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
    return eachDayOfInterval({ start, end })
  }, [month])

  const trainingsByDay = useMemo(() => {
    const map: Record<string, Training[]> = {}
    for (const t of trainings) {
      const key = format(parseISO(t.date), 'yyyy-MM-dd')
      ;(map[key] ||= []).push(t)
    }
    return map
  }, [trainings])

  const upcoming = useMemo(
    () => trainings.filter((t) => parseISO(t.date) >= new Date()).sort((a, b) => +parseISO(a.date) - +parseISO(b.date)),
    [trainings]
  )

  const openCreate = (date?: Date) => {
    setEditing(null)
    setForm({
      title: '', description: '',
      date: format(date || new Date(), 'yyyy-MM-dd'),
      startTime: '18:00', endTime: '19:30', location: '',
    })
    setDialogOpen(true)
  }

  const openEdit = (t: Training) => {
    setEditing(t)
    setForm({
      title: t.title,
      description: t.description || '',
      date: format(parseISO(t.date), 'yyyy-MM-dd'),
      startTime: t.startTime, endTime: t.endTime, location: t.location || '',
    })
    setDialogOpen(true)
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        title: form.title,
        description: form.description || null,
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
        location: form.location || null,
      }
      if (editing) {
        await api(`/api/trainings/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) })
        toast.success('Treino atualizado!')
      } else {
        await api('/api/trainings', { method: 'POST', body: JSON.stringify(payload) })
        toast.success('Treino criado e atletas notificados!')
      }
      setDialogOpen(false)
      load()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  const openDetail = (t: Training) => {
    setDetail(t)
    const map: Record<string, AttendanceStatus> = {}
    for (const a of athletes) {
      const rec = t.attendance?.find((x) => x.athleteId === a.id)
      map[a.id] = (rec?.status as AttendanceStatus) || 'present'
    }
    setAttendance(map)
  }

  const saveAttendance = async () => {
    if (!detail) return
    setSavingAttendance(true)
    try {
      const list = Object.entries(attendance).map(([athleteId, status]) => ({ athleteId, status }))
      await api(`/api/trainings/${detail.id}/attendance`, {
        method: 'POST', body: JSON.stringify({ attendance: list }),
      })
      toast.success('Presença registrada!')
      load()
      // atualiza detail
      setDetail((d) => d ? { ...d, attendance: list.map((l, idx) => ({ id: idx.toString(), trainingId: d.id, athleteId: l.athleteId, status: l.status, notes: null, createdAt: new Date().toISOString() })) } : null)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSavingAttendance(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    try {
      await api(`/api/trainings/${deleteId}`, { method: 'DELETE' })
      toast.success('Treino removido.')
      load()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setDeleteId(null)
    }
  }

  const counts = useMemo(() => {
    let present = 0, absent = 0, justified = 0
    for (const v of Object.values(attendance)) {
      if (v === 'present') present++
      else if (v === 'absent') absent++
      else justified++
    }
    return { present, absent, justified }
  }, [attendance])

  return (
    <div>
      <PageHeader
        title="Treinos"
        description="Agenda de treinamentos da equipe."
        icon={<CalendarDays className="h-6 w-6" />}
        actions={canManage && <Button onClick={() => openCreate()}><Plus className="mr-2 h-4 w-4" /> Novo Treino</Button>}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Treinos no mês" value={trainings.length} icon={<CalendarDays className="h-5 w-5" />} />
        <StatCard label="Próximos treinos" value={upcoming.length} icon={<Clock className="h-5 w-5" />} accent="chart-2" />
        <StatCard label="Atletas no elenco" value={athletes.length} icon={<Users className="h-5 w-5" />} accent="chart-5" />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="calendar"><Calendar className="mr-1.5 h-4 w-4" /> Calendário</TabsTrigger>
          <TabsTrigger value="list"><List className="mr-1.5 h-4 w-4" /> Lista</TabsTrigger>
        </TabsList>

        {/* Calendário */}
        <TabsContent value="calendar">
          <Card className="shadow-sm">
            <CardContent className="p-4 sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <button
                  onClick={() => setMonth(subMonths(month, 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full border transition-colors hover:bg-muted hover:shadow-sm"
                  title="Mês anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="text-center">
                  <h3 className="text-lg font-bold capitalize">{format(month, 'MMMM yyyy', { locale: ptBR })}</h3>
                  <p className="text-xs text-muted-foreground">{trainings.length} treino(s) no mês</p>
                </div>
                <button
                  onClick={() => setMonth(addMonths(month, 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full border transition-colors hover:bg-muted hover:shadow-sm"
                  title="Próximo mês"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="mb-2 grid grid-cols-7 gap-1 text-center">
                {WEEKDAYS.map((d) => <div key={d} className="py-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">{d}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {days.map((day) => {
                  const key = format(day, 'yyyy-MM-dd')
                  const dayTrainings = trainingsByDay[key] || []
                  const inMonth = isSameMonth(day, month)
                  const today = isToday(day)
                  return (
                    <button
                      key={key}
                      onClick={() => dayTrainings.length > 0 ? openDetail(dayTrainings[0]) : canManage ? openCreate(day) : undefined}
                      className={cn(
                        'relative flex h-[80px] flex-col rounded-lg border p-1.5 text-left transition-all sm:h-[96px]',
                        inMonth ? 'bg-card' : 'bg-muted/20 opacity-40',
                        today && 'border-primary bg-primary/5 ring-1 ring-primary/40',
                        !today && 'hover:border-primary hover:shadow-sm',
                        dayTrainings.length > 0 && !today && 'border-primary/30'
                      )}
                    >
                      <span className={cn(
                        'flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                        today ? 'bg-primary text-primary-foreground' : inMonth ? 'text-foreground' : 'text-muted-foreground'
                      )}>{format(day, 'd')}</span>
                      <div className="mt-auto space-y-0.5 overflow-hidden">
                        {dayTrainings.slice(0, 2).map((t) => (
                          <div key={t.id} className="flex items-center gap-0.5 truncate rounded bg-primary/10 px-1 py-0.5 text-[10px] font-medium text-primary">
                            <span className="shrink-0 font-bold">{t.startTime}</span>
                            <span className="truncate">{t.title}</span>
                          </div>
                        ))}
                        {dayTrainings.length > 2 && (
                          <div className="text-[10px] font-medium text-muted-foreground">+{dayTrainings.length - 2} mais</div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Lista */}
        <TabsContent value="list">
          {loading ? (
            <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
          ) : upcoming.length === 0 ? (
            <EmptyState icon={<CalendarDays className="h-6 w-6" />} title="Nenhum treino agendado" description="Crie um novo treino para a equipe." action={canManage && <Button onClick={() => openCreate()}><Plus className="mr-2 h-4 w-4" /> Criar treino</Button>} />
          ) : (
            <div className="space-y-3">
              {trainings.sort((a, b) => +parseISO(a.date) - +parseISO(b.date)).map((t, i) => {
                const past = parseISO(t.date) < new Date()
                return (
                  <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                    <Card className="cursor-pointer transition-all hover:shadow-md" onClick={() => openDetail(t)}>
                      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-4">
                          <div className={cn('flex h-14 w-14 flex-col items-center justify-center rounded-xl', past ? 'bg-muted text-muted-foreground' : 'bg-primary/10 text-primary')}>
                            <span className="text-xs font-medium uppercase">{format(parseISO(t.date), 'EEE', { locale: ptBR })}</span>
                            <span className="text-xl font-bold leading-none">{format(parseISO(t.date), 'd')}</span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold">{t.title}</p>
                              {past && <Badge variant="outline" className="text-xs">Realizado</Badge>}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {t.startTime} - {t.endTime}</span>
                              {t.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {t.location}</span>}
                            </div>
                          </div>
                        </div>
                        {canManage && (
                          <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                            <Button variant="outline" size="sm" onClick={() => openEdit(t)}><Pencil className="h-3.5 w-3.5" /></Button>
                            <Button variant="outline" size="sm" onClick={() => setDeleteId(t.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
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
      </Tabs>

      {/* Dialog criar/editar */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar treino' : 'Novo treino'}</DialogTitle>
            <DialogDescription>{editing ? 'Atualize os dados do treinamento.' : 'Agende um novo treinamento. Os atletas serão notificados.'}</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-2"><Label>Título *</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div className="space-y-2"><Label>Descrição</Label><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Data *</Label><Input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div className="space-y-2"><Label>Local</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
              <div className="space-y-2"><Label>Início *</Label><Input type="time" required value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
              <div className="space-y-2"><Label>Fim *</Label><Input type="time" required value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Sheet detalhe + presença */}
      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          {detail && (
            <>
              <SheetHeader>
                <SheetTitle>{detail.title}</SheetTitle>
                <SheetDescription>
                  {format(parseISO(detail.date), "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })} · {detail.startTime} - {detail.endTime}
                </SheetDescription>
              </SheetHeader>
              {detail.location && <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="h-4 w-4" /> {detail.location}</p>}
              {detail.description && <p className="mt-3 rounded-lg bg-muted/40 p-3 text-sm">{detail.description}</p>}

              {canManage && (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-emerald-500/10 p-2 text-center"><p className="text-xl font-bold text-emerald-600">{counts.present}</p><p className="text-xs text-muted-foreground">Presentes</p></div>
                  <div className="rounded-lg bg-rose-500/10 p-2 text-center"><p className="text-xl font-bold text-rose-600">{counts.absent}</p><p className="text-xs text-muted-foreground">Ausentes</p></div>
                  <div className="rounded-lg bg-amber-500/10 p-2 text-center"><p className="text-xl font-bold text-amber-600">{counts.justified}</p><p className="text-xs text-muted-foreground">Justificados</p></div>
                </div>
              )}

              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="text-sm font-semibold">Lista de presença</h4>
                  {canManage && (
                    <Button size="sm" onClick={saveAttendance} disabled={savingAttendance}>
                      {savingAttendance ? 'Salvando...' : <><Check className="mr-1.5 h-3.5 w-3.5" /> Salvar</>}
                    </Button>
                  )}
                </div>
                {athletes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum atleta no elenco.</p>
                ) : (
                  <div className="space-y-1.5">
                    {athletes.map((a) => {
                      const status = attendance[a.id] || 'present'
                      return (
                        <div key={a.id} className="flex items-center justify-between rounded-lg border p-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{a.profile?.name?.charAt(0)}</div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{a.profile?.name}</p>
                              <p className="text-xs text-muted-foreground">{a.position} {a.jerseyNumber != null && `· #${a.jerseyNumber}`}</p>
                            </div>
                          </div>
                          {canManage ? (
                            <div className="flex gap-1">
                              {STATUS_OPTIONS.map((o) => (
                                <button
                                  key={o.value}
                                  onClick={() => setAttendance((p) => ({ ...p, [a.id]: o.value }))}
                                  className={cn(
                                    'rounded-md px-2 py-1 text-[11px] font-medium transition-all',
                                    status === o.value ? o.cls : 'bg-muted text-muted-foreground hover:bg-muted/70'
                                  )}
                                >
                                  {o.label}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <AttendanceBadge status={status} />
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover treino?</AlertDialogTitle>
            <AlertDialogDescription>O treinamento será removido permanentemente, incluindo os registros de presença.</AlertDialogDescription>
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
