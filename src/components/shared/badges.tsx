'use client'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type {
  MatchStatus,
  AttendanceStatus,
  Role,
  NotificationType,
} from '@/types'

const matchStatusMap: Record<MatchStatus, { label: string; className: string }> = {
  scheduled: { label: 'Agendado', className: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300' },
  in_progress: { label: 'Em andamento', className: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  finished: { label: 'Finalizado', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  cancelled: { label: 'Cancelado', className: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' },
}

export function MatchStatusBadge({ status }: { status: MatchStatus }) {
  const s = matchStatusMap[status]
  return (
    <Badge variant="secondary" className={cn('font-medium', s.className)}>
      {s.label}
    </Badge>
  )
}

const attendanceMap: Record<AttendanceStatus, { label: string; className: string }> = {
  present: { label: 'Presente', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  absent: { label: 'Ausente', className: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' },
  justified: { label: 'Justificado', className: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
}

export function AttendanceBadge({ status }: { status: AttendanceStatus }) {
  const s = attendanceMap[status]
  return (
    <Badge variant="secondary" className={cn('font-medium', s.className)}>
      {s.label}
    </Badge>
  )
}

const roleMap: Record<Role, { label: string; className: string }> = {
  admin: { label: 'Administrador', className: 'bg-primary/10 text-primary' },
  coach: { label: 'Técnico', className: 'bg-chart-2/10 text-chart-2' },
  athlete: { label: 'Atleta', className: 'bg-muted text-muted-foreground' },
}

export function RoleBadge({ role }: { role: Role }) {
  const r = roleMap[role]
  return (
    <Badge variant="secondary" className={cn('font-medium', r.className)}>
      {r.label}
    </Badge>
  )
}

const notifTypeMap: Record<NotificationType, string> = {
  info: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  training: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  match: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  warning: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
}

export function NotificationTypeBadge({ type }: { type: NotificationType }) {
  return (
    <Badge variant="secondary" className={cn('font-medium', notifTypeMap[type])}>
      {type}
    </Badge>
  )
}

/** Calcula idade a partir de data de nascimento ISO. */
export function calcAge(birthIso?: string | null): number | null {
  if (!birthIso) return null
  const d = new Date(birthIso)
  const diff = Date.now() - d.getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25))
}
