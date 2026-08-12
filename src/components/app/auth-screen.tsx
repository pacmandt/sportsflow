'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Trophy, Users, CalendarDays, BarChart3, ShieldCheck, Mail,
  Lock, User, ArrowRight, Loader2, Goal, Dumbbell, Activity,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { useAppStore } from '@/store/app-store'
import type { Profile, Team } from '@/types'

type Mode = 'login' | 'register' | 'forgot'

const demoAccounts = [
  { label: 'Administrador', email: 'admin@clube.com', role: 'admin' },
  { label: 'Técnico', email: 'tecnico@clube.com', role: 'coach' },
  { label: 'Atleta', email: 'atleta1@clube.com', role: 'athlete' },
]

export function AuthScreen() {
  const [mode, setMode] = useState<Mode>('login')
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'athlete',
  })
  const setUser = useAppStore((s) => s.setUser)
  const setActiveTeam = useAppStore((s) => s.setActiveTeam)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (mode === 'login') {
        const res = await api<{ profile: Profile; activeTeam: Team | null }>(
          '/api/auth/login',
          { method: 'POST', body: JSON.stringify({ email: form.email, password: form.password }) }
        )
        setUser(res.profile)
        if (res.activeTeam) setActiveTeam(res.activeTeam)
        toast.success(`Bem-vindo, ${res.profile.name}!`)
      } else if (mode === 'register') {
        const res = await api<{ profile: Profile; activeTeam: Team | null }>(
          '/api/auth/register',
          { method: 'POST', body: JSON.stringify(form) }
        )
        setUser(res.profile)
        if (res.activeTeam) setActiveTeam(res.activeTeam)
        toast.success('Conta criada com sucesso!')
      } else {
        toast.info(
          'Em produção, o link de recuperação seria enviado pelo Supabase Auth. ' +
          'No modo demo, faça login com uma conta de teste.'
        )
        setMode('login')
      }
    } catch (e: any) {
      toast.error(e.message || 'Erro ao processar.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (email: string) => {
    setForm((f) => ({ ...f, email, password: '123456' }))
    setMode('login')
  }

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-2">
      {/* Lado esquerdo — branding */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-sidebar p-12 text-sidebar-foreground">
        <div className="absolute inset-0 pitch-pattern opacity-40" />
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-chart-2/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
            <Trophy className="h-7 w-7" />
          </div>
          <div>
            <p className="font-bold text-lg leading-none">Estrela</p>
            <p className="text-xs text-sidebar-foreground/70">Gestão Esportiva</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-bold leading-tight">
              Gerencie sua equipe<br />em um só lugar.
            </h1>
            <p className="mt-3 text-sidebar-foreground/70 max-w-md">
              Atletas, treinos, jogos, presenças e estatísticas centralizados
              em uma plataforma moderna e segura.
            </p>
          </motion.div>

          <div className="grid grid-cols-2 gap-3 max-w-md">
            {[
              { icon: Users, label: 'Atletas' },
              { icon: CalendarDays, label: 'Treinos' },
              { icon: Trophy, label: 'Jogos' },
              { icon: BarChart3, label: 'Estatísticas' },
            ].map((f, i) => (
              <motion.div
                key={f.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 * i }}
                className="flex items-center gap-3 rounded-xl bg-sidebar-accent/60 p-3"
              >
                <f.icon className="h-5 w-5 text-primary" />
                <span className="text-sm font-medium">{f.label}</span>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-sidebar-foreground/60">
          <ShieldCheck className="h-4 w-4" />
          Protegido por Supabase RLS
        </div>
      </div>

      {/* Lado direito — formulário */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <p className="font-bold text-lg leading-none">Estrela</p>
              <p className="text-xs text-muted-foreground">Gestão Esportiva</p>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="text-2xl font-bold">
                {mode === 'login' && 'Acesse sua conta'}
                {mode === 'register' && 'Crie sua conta'}
                {mode === 'forgot' && 'Recuperar senha'}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {mode === 'login' && 'Bem-vindo de volta! Entre para continuar.'}
                {mode === 'register' && 'Comece a gerenciar sua equipe agora.'}
                {mode === 'forgot' && 'Enviaremos um link de recuperação.'}
              </p>

              <form onSubmit={submit} className="mt-6 space-y-4">
                {mode === 'register' && (
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome completo</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="name" required value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Seu nome" className="pl-9"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">E-mail</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email" type="email" required value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="voce@exemplo.com" className="pl-9"
                    />
                  </div>
                </div>

                {mode !== 'forgot' && (
                  <div className="space-y-2">
                    <Label htmlFor="password">Senha</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="password" type="password" required value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        placeholder="••••••••" className="pl-9"
                      />
                    </div>
                  </div>
                )}

                {mode === 'register' && (
                  <div className="space-y-2">
                    <Label htmlFor="role">Tipo de usuário</Label>
                    <Select
                      value={form.role}
                      onValueChange={(v) => setForm({ ...form, role: v })}
                    >
                      <SelectTrigger id="role">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Administrador</SelectItem>
                        <SelectItem value="coach">Técnico</SelectItem>
                        <SelectItem value="athlete">Atleta</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {mode === 'login' && 'Entrar'}
                  {mode === 'register' && 'Criar conta'}
                  {mode === 'forgot' && 'Enviar link'}
                  {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
                </Button>
              </form>

              <div className="mt-5 text-center text-sm text-muted-foreground">
                {mode === 'login' && (
                  <>
                    <button
                      onClick={() => setMode('forgot')}
                      className="hover:text-primary transition-colors"
                    >
                      Esqueceu a senha?
                    </button>
                    <div className="mt-3">
                      Não tem conta?{' '}
                      <button
                        onClick={() => setMode('register')}
                        className="font-medium text-primary hover:underline"
                      >
                        Cadastre-se
                      </button>
                    </div>
                  </>
                )}
                {mode === 'register' && (
                  <div>
                    Já tem conta?{' '}
                    <button
                      onClick={() => setMode('login')}
                      className="font-medium text-primary hover:underline"
                    >
                      Entrar
                    </button>
                  </div>
                )}
                {mode === 'forgot' && (
                  <button
                    onClick={() => setMode('login')}
                    className="font-medium text-primary hover:underline"
                  >
                    Voltar para login
                  </button>
                )}
              </div>

              {mode === 'login' && (
                <div className="mt-8">
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">
                        Contas de demonstração
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {demoAccounts.map((a) => (
                      <button
                        key={a.email}
                        onClick={() => fillDemo(a.email)}
                        className="rounded-lg border p-2 text-center transition-colors hover:border-primary hover:bg-primary/5"
                      >
                        {a.role === 'admin' && <ShieldCheck className="mx-auto h-4 w-4 text-primary" />}
                        {a.role === 'coach' && <Dumbbell className="mx-auto h-4 w-4 text-chart-2" />}
                        {a.role === 'athlete' && <Activity className="mx-auto h-4 w-4 text-muted-foreground" />}
                        <span className="mt-1 block text-xs font-medium">{a.label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-center text-xs text-muted-foreground">
                    Senha: <span className="font-mono">123456</span>
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
