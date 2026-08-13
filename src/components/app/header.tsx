'use client'
import { useEffect, useState } from 'react'
import {
  Menu, Bell, LogOut, Moon, Sun, Search, Trophy, Check,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useAppStore } from '@/store/app-store'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { AppNotification } from '@/types'
import { NotificationTypeBadge } from '@/components/shared/badges'
import { cn } from '@/lib/utils'
import { GlobalSearch } from '@/components/app/global-search'

export function Header() {
  const { user, setSidebarOpen, setView, reset } = useAppStore()
  const { theme, setTheme } = useTheme()
  const [notifs, setNotifs] = useState<AppNotification[]>([])
  const [open, setOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const loadNotifs = async () => {
    try {
      const data = await api<AppNotification[]>('/api/notifications')
      setNotifs(data)
    } catch {}
  }

  // Atalho de teclado Ctrl/Cmd + K para abrir a busca
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    if (!user) return
    // Polling de notificações — padrão legítimo de data-fetching em effect
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadNotifs()
    const t = setInterval(() => void loadNotifs(), 30000)
    return () => clearInterval(t)
  }, [user])

  const unread = notifs.filter((n) => !n.read).length

  const markAllRead = async () => {
    try {
      await api('/api/notifications/read-all', { method: 'POST' })
      setNotifs((n) => n.map((x) => ({ ...x, read: true })))
      toast.success('Notificações marcadas como lidas')
    } catch {}
  }

  const markRead = async (id: string) => {
    try {
      await api(`/api/notifications/${id}`, {
        method: 'PUT', body: JSON.stringify({ read: true }),
      })
      setNotifs((n) =>
        n.map((x) => (x.id === id ? { ...x, read: true } : x))
      )
    } catch {}
  }

  const logout = async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' })
    } catch {}
    reset()
    toast.success('Sessão encerrada')
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md lg:px-6">
      <Button
        variant="ghost" size="icon" className="lg:hidden"
        onClick={() => useAppStore.getState().setSidebarOpen(true)}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <button
        onClick={() => setSearchOpen(true)}
        className="group hidden md:flex items-center gap-2 flex-1 max-w-md rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:border-primary/50"
      >
        <Search className="h-4 w-4" />
        <span className="flex-1 text-left">Buscar atletas, jogos, treinos...</span>
        <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      <Button
        variant="ghost" size="icon"
        className="md:hidden"
        onClick={() => setSearchOpen(true)}
      >
        <Search className="h-5 w-5" />
      </Button>

      <div className="ml-auto flex items-center gap-1.5">
          <Button
            variant="ghost" size="icon"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title="Alternar tema"
            suppressHydrationWarning
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>

        {/* Notificações */}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" onClick={loadNotifs}>
              <Bell className="h-5 w-5" />
              {unread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="flex items-center justify-between border-b p-3">
              <div className="flex items-center gap-2">
                <span className="font-semibold">Notificações</span>
                {unread > 0 && <Badge variant="secondary">{unread} novas</Badge>}
              </div>
              {unread > 0 && (
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={markAllRead}>
                  <Check className="mr-1 h-3.5 w-3.5" /> Marcar todas
                </Button>
              )}
            </div>
            <ScrollArea className="h-80">
              {notifs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center text-sm text-muted-foreground">
                  <Bell className="mb-2 h-8 w-8 opacity-40" />
                  Nenhuma notificação
                </div>
              ) : (
                <div className="divide-y">
                  {notifs.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => markRead(n.id)}
                      className={cn(
                        'flex w-full flex-col gap-1 p-3 text-left transition-colors hover:bg-muted/50',
                        !n.read && 'bg-primary/5'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">{n.title}</span>
                        {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                      <span className="text-[10px] text-muted-foreground/70">
                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: ptBR })}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
            <div className="border-t p-2">
              <Button
                variant="ghost" size="sm" className="w-full"
                onClick={() => { setOpen(false); setView('notifications') }}
              >
                Ver todas
              </Button>
            </div>
          </PopoverContent>
        </Popover>

        {/* Menu do usuário */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-9 w-9 rounded-full">
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="text-sm font-medium">{user?.name}</span>
                <span className="text-xs font-normal text-muted-foreground">{user?.email}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setView('settings')}>
              <Trophy className="mr-2 h-4 w-4" /> Meu perfil
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setView('settings-team')}>
              <Trophy className="mr-2 h-4 w-4" /> Minha equipe
            </DropdownMenuItem>
            {/* Logout desativado — modo desenvolvimento com login automático.
                Para reativar, descomente o bloco abaixo e restaure o import do LogOut. */}
            {/* <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
              <LogOut className="mr-2 h-4 w-4" /> Sair
            </DropdownMenuItem> */}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  )
}
