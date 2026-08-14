/**
 * Store global da aplicação (client).
 * Gerencia navegação por views (SPA) e dados do usuário logado.
 */
import { create } from 'zustand'
import type { Profile, Team } from '@/types'

export type ViewKey =
  | 'dashboard'
  | 'athletes'
  | 'athlete-detail'
  | 'trainings'
  | 'training-detail'
  | 'matches'
  | 'match-detail'
  | 'statistics'
  | 'finance'
  | 'notifications'
  | 'settings'
  | 'settings-team'
  | 'settings-users'
  | 'my-sports-profile'

interface AppState {
  user: Profile | null
  activeTeam: Team | null
  view: ViewKey
  // parâmetro de contexto (ex.: id do atleta/jogo/treino selecionado)
  selectedId: string | null
  sidebarOpen: boolean

  setUser: (u: Profile | null) => void
  setActiveTeam: (t: Team | null) => void
  setView: (v: ViewKey, id?: string | null) => void
  setSidebarOpen: (open: boolean) => void
  reset: () => void
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  activeTeam: null,
  view: 'dashboard',
  selectedId: null,
  sidebarOpen: false,

  setUser: (u) => set({ user: u }),
  setActiveTeam: (t) => set({ activeTeam: t }),
  setView: (v, id = null) =>
    set({ view: v, selectedId: id, sidebarOpen: false }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  reset: () =>
    set({ user: null, activeTeam: null, view: 'dashboard', selectedId: null }),
}))
