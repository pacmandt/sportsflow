'use client'
import { useEffect, useState } from 'react'
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput,
  CommandItem, CommandList, CommandSeparator,
} from '@/components/ui/command'
import {
  Users, Trophy, CalendarDays, BarChart3, Bell, Settings,
  LayoutDashboard, Search, Wallet,
} from 'lucide-react'
import { api } from '@/lib/api'
import { useAppStore } from '@/store/app-store'
import type { Athlete, Match, Training } from '@/types'

interface SearchResults {
  athletes: Athlete[]
  matches: Match[]
  trainings: Training[]
}

export function GlobalSearch({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const { setView } = useAppStore()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResults>({ athletes: [], matches: [], trainings: [] })

  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQuery('')
      setResults({ athletes: [], matches: [], trainings: [] })
    }
  }, [open])

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResults({ athletes: [], matches: [], trainings: [] })
      return
    }
    let cancelled = false
    const timer = setTimeout(() => {
      Promise.all([
        api<Athlete[]>(`/api/athletes?search=${encodeURIComponent(q)}`),
        api<Match[]>(`/api/matches`),
        api<Training[]>(`/api/trainings`),
      ])
        .then(([athletes, matches, trainings]) => {
          if (cancelled) return
          const lower = q.toLowerCase()
          setResults({
            athletes: athletes.slice(0, 5),
            matches: matches.filter((m) => m.opponent.toLowerCase().includes(lower)).slice(0, 5),
            trainings: trainings.filter((tr) => tr.title.toLowerCase().includes(lower)).slice(0, 5),
          })
        })
        .catch(() => {})
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query])

  const go = (view: any, id?: string) => {
    setView(view, id)
    onOpenChange(false)
  }

  const hasResults =
    results.athletes.length > 0 ||
    results.matches.length > 0 ||
    results.trainings.length > 0

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} shouldFilter={false}>
      <CommandInput
        placeholder="Buscar atletas, jogos, treinos ou navegar..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        {query.length >= 2 && !hasResults && (
          <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>
        )}

        {/* Navegação rápida — apenas quando não há busca ativa */}
        {query.length < 2 && (
          <CommandGroup heading="Navegação">
          <CommandItem onSelect={() => go('dashboard')}>
            <LayoutDashboard className="mr-2 h-4 w-4" /> Dashboard
          </CommandItem>
          <CommandItem onSelect={() => go('athletes')}>
            <Users className="mr-2 h-4 w-4" /> Atletas
          </CommandItem>
          <CommandItem onSelect={() => go('trainings')}>
            <CalendarDays className="mr-2 h-4 w-4" /> Treinos
          </CommandItem>
          <CommandItem onSelect={() => go('matches')}>
            <Trophy className="mr-2 h-4 w-4" /> Jogos
          </CommandItem>
          <CommandItem onSelect={() => go('statistics')}>
            <BarChart3 className="mr-2 h-4 w-4" /> Estatísticas
          </CommandItem>
          <CommandItem onSelect={() => go('finance')}>
            <Wallet className="mr-2 h-4 w-4" /> Financeiro
          </CommandItem>
          <CommandItem onSelect={() => go('notifications')}>
            <Bell className="mr-2 h-4 w-4" /> Notificações
          </CommandItem>
          <CommandItem onSelect={() => go('settings')}>
            <Settings className="mr-2 h-4 w-4" /> Configurações
          </CommandItem>
        </CommandGroup>
        )}

        {hasResults && <CommandSeparator />}

        {/* Atletas */}
        {results.athletes.length > 0 && (
          <CommandGroup heading="Atletas">
            {results.athletes.map((a) => (
              <CommandItem
                key={a.id}
                onSelect={() => {
                  setView('athletes')
                  onOpenChange(false)
                  // abre o dialog de detalhe via um evento customizado
                  window.dispatchEvent(new CustomEvent('open-athlete', { detail: a.id }))
                }}
              >
                <div className="mr-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                  {a.profile?.name?.charAt(0)}
                </div>
                <span>{a.profile?.name}</span>
                <span className="ml-auto text-xs text-muted-foreground">{a.position}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {/* Jogos */}
        {results.matches.length > 0 && (
          <CommandGroup heading="Jogos">
            {results.matches.map((m) => (
              <CommandItem
                key={m.id}
                onSelect={() => {
                  setView('matches')
                  onOpenChange(false)
                  window.dispatchEvent(new CustomEvent('open-match', { detail: m.id }))
                }}
              >
                <Trophy className="mr-2 h-4 w-4 text-muted-foreground" />
                <span>vs {m.opponent}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {new Date(m.date).toLocaleDateString('pt-BR')}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {/* Treinos */}
        {results.trainings.length > 0 && (
          <CommandGroup heading="Treinos">
            {results.trainings.map((t) => (
              <CommandItem
                key={t.id}
                onSelect={() => {
                  setView('trainings')
                  onOpenChange(false)
                  window.dispatchEvent(new CustomEvent('open-training', { detail: t.id }))
                }}
              >
                <CalendarDays className="mr-2 h-4 w-4 text-muted-foreground" />
                <span>{t.title}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {new Date(t.date).toLocaleDateString('pt-BR')}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  )
}
