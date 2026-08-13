'use client'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Shield, Users, Crown, UserCog, ChevronLeft, Mail, Calendar, Trophy,
} from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { api } from '@/lib/api'
import { useAppStore } from '@/store/app-store'
import type { Profile, Team, Role } from '@/types'
import { PageHeader, SectionCard, StatCard } from '@/components/shared/ui-bits'
import { RoleBadge } from '@/components/shared/badges'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface Member extends Profile {
  memberRole: Role
  joinedAt: string
}

export function SettingsTeamView() {
  const { user, activeTeam, setView } = useAppStore()
  const isAdmin = user?.role === 'admin'

  const [members, setMembers] = useState<Member[]>([])
  const [team, setTeam] = useState<Team | null>(activeTeam)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const [m, teams] = await Promise.all([
        isAdmin ? api<Member[]>('/api/users') : Promise.resolve([]),
        api<Team[]>('/api/teams'),
      ])
      setMembers(m)
      setTeam(teams[0] || null)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const changeRole = async (profileId: string, role: string) => {
    setSaving(profileId)
    try {
      await api('/api/users', {
        method: 'PUT',
        body: JSON.stringify({ profileId, role }),
      })
      setMembers((prev) =>
        prev.map((m) => (m.id === profileId ? { ...m, memberRole: role as Role } : m))
      )
      toast.success('Permissão atualizada!')
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(null)
    }
  }

  const counts = {
    admin: members.filter((m) => m.memberRole === 'admin').length,
    coach: members.filter((m) => m.memberRole === 'coach').length,
    athlete: members.filter((m) => m.memberRole === 'athlete').length,
  }

  return (
    <div>
      <PageHeader
        title="Minha equipe"
        description="Gerencie membros e permissões da equipe."
        icon={<Shield className="h-6 w-6" />}
        actions={
          <Button variant="ghost" size="sm" onClick={() => setView('settings')}>
            <ChevronLeft className="mr-1.5 h-4 w-4" /> Voltar
          </Button>
        }
      />

      {/* Card da equipe */}
      {team && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <Card className="overflow-hidden shadow-sm">
            <div className="relative h-24 overflow-hidden bg-gradient-to-br from-primary/20 via-primary/10 to-primary/5">
              <div className="absolute inset-0 pitch-pattern opacity-60" />
              <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary/20 blur-2xl" />
            </div>
            <CardContent className="p-5">
              <div className="-mt-12 flex items-end gap-4">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-background bg-primary text-2xl font-bold text-primary-foreground shadow-lg">
                  {team.name.charAt(0)}
                </div>
                <div className="flex-1 pb-1">
                  <h2 className="text-xl font-bold">{team.name}</h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="bg-primary/10 text-primary">{team.sport}</Badge>
                    <span className="text-xs text-muted-foreground">Criada em {format(new Date(team.createdAt), "dd/MM/yyyy", { locale: ptBR })}</span>
                  </div>
                  {team.description && <p className="mt-2 text-sm text-muted-foreground">{team.description}</p>}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Stats de membros */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Administradores" value={counts.admin} icon={<Crown className="h-5 w-5" />} accent="primary" />
        <StatCard label="Técnicos" value={counts.coach} icon={<UserCog className="h-5 w-5" />} accent="chart-2" />
        <StatCard label="Atletas" value={counts.athlete} icon={<Users className="h-5 w-5" />} accent="chart-5" />
      </div>

      {/* Lista de membros */}
      {isAdmin ? (
        <SectionCard title="Membros da equipe" description="Gerencie permissões de cada membro">
          {loading ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : members.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum membro encontrado.</p>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {members.map((m, i) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex flex-col gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border-2 border-primary/10">
                      <AvatarFallback className={cn(
                        'font-bold',
                        m.memberRole === 'admin' && 'bg-primary/10 text-primary',
                        m.memberRole === 'coach' && 'bg-chart-2/10 text-chart-2',
                        m.memberRole === 'athlete' && 'bg-muted text-muted-foreground',
                      )}>
                        {m.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{m.name}</p>
                        {m.id === user?.id && <Badge variant="outline" className="text-[10px]">Você</Badge>}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {m.email}</span>
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> Entrou em {format(parseISO(m.joinedAt), "dd/MM/yyyy", { locale: ptBR })}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <RoleBadge role={m.memberRole} />
                    <Select
                      value={m.memberRole}
                      onValueChange={(v) => changeRole(m.id, v)}
                      disabled={saving === m.id || m.id === user?.id}
                    >
                      <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Administrador</SelectItem>
                        <SelectItem value="coach">Técnico</SelectItem>
                        <SelectItem value="athlete">Atleta</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </SectionCard>
      ) : (
        <SectionCard title="Sem permissão" description="Apenas administradores podem gerenciar membros">
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Shield className="mb-3 h-12 w-12 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              Você não tem permissão para visualizar e gerenciar membros da equipe.
            </p>
            <p className="mt-1 text-xs text-muted-foreground/70">
              Contate um administrador caso precise de acesso.
            </p>
          </div>
        </SectionCard>
      )}
    </div>
  )
}
