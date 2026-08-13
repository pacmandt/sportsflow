'use client'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell, CheckCheck, Trash2, CalendarDays, Trophy, Info, AlertTriangle, CheckCircle, Clock3,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { api } from '@/lib/api'
import type { AppNotification, NotificationType } from '@/types'
import { PageHeader, EmptyState } from '@/components/shared/ui-bits'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

const iconMap: Record<NotificationType, { icon: typeof Bell; cls: string }> = {
  info: { icon: Info, cls: 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300' },
  training: { icon: CalendarDays, cls: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300' },
  match: { icon: Trophy, cls: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300' },
  success: { icon: CheckCircle, cls: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300' },
  warning: { icon: AlertTriangle, cls: 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300' },
}

export function NotificationsView() {
  const [notifs, setNotifs] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('all')

  const load = async () => {
    setLoading(true)
    try {
      setNotifs(await api<AppNotification[]>('/api/notifications'))
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const unread = notifs.filter((n) => !n.read).length

  const filtered = tab === 'unread' ? notifs.filter((n) => !n.read) : notifs

  const markAll = async () => {
    try {
      await api('/api/notifications/read-all', { method: 'POST' })
      setNotifs((n) => n.map((x) => ({ ...x, read: true })))
      toast.success('Todas marcadas como lidas')
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const markRead = async (id: string) => {
    try {
      await api(`/api/notifications/${id}`, { method: 'PUT', body: JSON.stringify({ read: true }) })
      setNotifs((n) => n.map((x) => (x.id === id ? { ...x, read: true } : x)))
    } catch {}
  }

  const remove = async (id: string) => {
    try {
      await api(`/api/notifications/${id}`, { method: 'DELETE' })
      setNotifs((n) => n.filter((x) => x.id !== id))
      toast.success('Notificação removida')
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  return (
    <div>
      <PageHeader
        title="Notificações"
        description="Avisos sobre treinos, jogos e atividades."
        icon={<Bell className="h-6 w-6" />}
        actions={unread > 0 && <Button variant="outline" onClick={markAll}><CheckCheck className="mr-2 h-4 w-4" /> Marcar todas como lidas</Button>}
      />

      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList>
          <TabsTrigger value="all">Todas ({notifs.length})</TabsTrigger>
          <TabsTrigger value="unread">Não lidas ({unread})</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={<Bell className="h-6 w-6" />} title={tab === 'unread' ? 'Sem notificações não lidas' : 'Nenhuma notificação'} description="Você está em dia!" />
      ) : (
        <div className="space-y-2">
          <AnimatePresence>
            {filtered.map((n, i) => {
              const cfg = iconMap[n.type]
              return (
                <motion.div
                  key={n.id}
                  layout
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ delay: i * 0.02 }}
                >
                  <Card
                    className={cn(
                      'group relative cursor-pointer overflow-hidden border-l-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md',
                      n.type === 'training' && 'border-l-emerald-500',
                      n.type === 'match' && 'border-l-amber-500',
                      n.type === 'warning' && 'border-l-rose-500',
                      n.type === 'success' && 'border-l-emerald-500',
                      n.type === 'info' && 'border-l-teal-500',
                      !n.read && 'bg-primary/5',
                      n.read && 'opacity-75'
                    )}
                    onClick={() => !n.read && markRead(n.id)}
                  >
                    <CardContent className="flex items-start gap-3 p-4">
                      <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg shadow-sm', cfg.cls)}>
                        <cfg.icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className={cn('leading-tight', !n.read ? 'font-bold' : 'font-medium')}>{n.title}</p>
                          {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" title="Não lida" />}
                        </div>
                        <p className="mt-0.5 text-sm text-muted-foreground">{n.message}</p>
                        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground/70">
                          <Clock3 className="h-3 w-3" />
                          {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: ptBR })}
                        </p>
                      </div>
                      <Button
                        variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                        onClick={(e) => { e.stopPropagation(); remove(n.id) }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
