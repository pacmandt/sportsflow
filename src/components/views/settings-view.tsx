'use client'
import { useEffect, useState } from 'react'
import { Settings, User, Save, Mail, Calendar, Shield, Moon, Sun, Monitor } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { api } from '@/lib/api'
import { useAppStore } from '@/store/app-store'
import type { Profile, Team } from '@/types'
import { PageHeader, SectionCard } from '@/components/shared/ui-bits'
import { RoleBadge } from '@/components/shared/badges'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Switch } from '@/components/ui/switch'
import { useTheme } from 'next-themes'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export function SettingsView() {
  const { user, setUser, activeTeam } = useAppStore()
  const { theme, setTheme } = useTheme()
  const [name, setName] = useState(user?.name || '')
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '')
  const [saving, setSaving] = useState(false)
  const [team, setTeam] = useState<Team | null>(activeTeam)

  useEffect(() => {
    if (user) {
      setName(user.name)
      setAvatarUrl(user.avatarUrl || '')
    }
  }, [user])

  useEffect(() => {
    api<Team[]>('/api/teams').then((teams) => setTeam(teams[0] || null)).catch(() => {})
  }, [])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const updated = await api<Profile>('/api/profile', {
        method: 'PUT', body: JSON.stringify({ name, avatarUrl }),
      })
      setUser(updated)
      toast.success('Perfil atualizado!')
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  if (!user) return null

  return (
    <div>
      <PageHeader title="Configurações" description="Gerencie seu perfil e preferências." icon={<Settings className="h-6 w-6" />} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Perfil */}
        <div className="lg:col-span-2">
          <SectionCard title="Meu perfil" description="Atualize suas informações pessoais">
            <form onSubmit={save} className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-20 w-20 border-2 border-primary/20">
                  <AvatarFallback className="bg-primary/10 text-2xl font-bold text-primary">
                    {name.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <Label>URL da foto</Label>
                  <Input value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." className="mt-1" />
                  <p className="mt-1 text-xs text-muted-foreground">Cole a URL de uma imagem (opcional)</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Nome</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>E-mail</Label>
                  <Input value={user.email} disabled className="bg-muted/50" />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Label className="text-muted-foreground">Função:</Label>
                <RoleBadge role={user.role} />
              </div>

              <Button type="submit" disabled={saving}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? 'Salvando...' : 'Salvar alterações'}
              </Button>
            </form>
          </SectionCard>
        </div>

        {/* Sidebar info */}
        <div className="space-y-4">
          <Card>
            <CardContent className="p-5">
              <h3 className="mb-3 flex items-center gap-2 font-semibold"><User className="h-4 w-4" /> Conta</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Membro desde</dt><dd>{format(new Date(user.createdAt), 'dd/MM/yyyy', { locale: ptBR })}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">E-mail</dt><dd className="truncate ml-2" title={user.email}>{user.email}</dd></div>
              </dl>
            </CardContent>
          </Card>

          {team && (
            <Card>
              <CardContent className="p-5">
                <h3 className="mb-3 flex items-center gap-2 font-semibold"><Shield className="h-4 w-4" /> Minha equipe</h3>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 font-bold text-primary">
                    {team.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium">{team.name}</p>
                    <p className="text-xs text-muted-foreground">{team.sport}</p>
                  </div>
                </div>
                {team.description && <p className="mt-3 text-sm text-muted-foreground">{team.description}</p>}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="p-5">
              <h3 className="mb-3 flex items-center gap-2 font-semibold"><Sun className="h-4 w-4" /> Aparência</h3>
              <div className="space-y-2">
                {[
                  { value: 'light', label: 'Claro', icon: Sun },
                  { value: 'dark', label: 'Escuro', icon: Moon },
                  { value: 'system', label: 'Sistema', icon: Monitor },
                ].map((t) => (
                  <button
                    key={t.value}
                    onClick={() => setTheme(t.value)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg border p-2.5 text-sm transition-colors',
                      theme === t.value ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'
                    )}
                  >
                    <t.icon className="h-4 w-4" /> {t.label}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <h3 className="mb-3 font-semibold">Preferências</h3>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Notificações</p>
                  <p className="text-xs text-muted-foreground">Receber avisos no app</p>
                </div>
                <Switch defaultChecked />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
