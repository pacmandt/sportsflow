/**
 * Tipos compartilhados — espelham o schema do Supabase.
 */
export type Role = 'admin' | 'coach' | 'athlete'

export interface Profile {
  id: string
  email: string
  name: string
  role: Role
  avatarUrl?: string | null
  createdAt: string
}

export interface Team {
  id: string
  name: string
  sport: string
  logoUrl?: string | null
  description?: string | null
  ownerId?: string | null
  createdAt: string
}

export interface TeamMember {
  id: string
  teamId: string
  profileId: string
  role: Role
  createdAt: string
}

export type Position =
  | 'Goleiro'
  | 'Zagueiro'
  | 'Lateral'
  | 'Volante'
  | 'Meia'
  | 'Atacante'
  | 'Ponta'

export interface Athlete {
  id: string
  profileId: string
  teamId: string
  position?: string | null
  jerseyNumber?: number | null
  birthDate?: string | null
  height?: number | null
  weight?: number | null
  createdAt: string
  // joins opcionais
  profile?: Profile
  team?: Team
}

export interface Training {
  id: string
  teamId: string
  title: string
  description?: string | null
  date: string
  startTime: string
  endTime: string
  location?: string | null
  createdBy?: string | null
  createdAt: string
  team?: Team
  attendance?: TrainingAttendance[]
}

export type AttendanceStatus = 'present' | 'absent' | 'justified'

export interface TrainingAttendance {
  id: string
  trainingId: string
  athleteId: string
  status: AttendanceStatus
  notes?: string | null
  createdAt: string
  athlete?: Athlete
}

export type MatchStatus =
  | 'scheduled'
  | 'in_progress'
  | 'finished'
  | 'cancelled'

export interface Match {
  id: string
  teamId: string
  opponent: string
  date: string
  time: string
  location?: string | null
  competition?: string | null
  status: MatchStatus
  teamScore: number
  opponentScore: number
  createdBy?: string | null
  createdAt: string
  team?: Team
  statistics?: PlayerStatistic[]
}

export interface PlayerStatistic {
  id: string
  matchId: string
  athleteId: string
  minutesPlayed: number
  goals: number
  assists: number
  yellowCards: number
  redCards: number
  createdAt: string
  athlete?: Athlete
  match?: Match
}

export type NotificationType =
  | 'info'
  | 'training'
  | 'match'
  | 'success'
  | 'warning'

export interface AppNotification {
  id: string
  profileId: string
  title: string
  message: string
  type: NotificationType
  read: boolean
  createdAt: string
}

export interface DashboardData {
  nextMatch?: Match
  nextTraining?: Training
  athletesCount: number
  matchesPlayed: number
  wins: number
  draws: number
  losses: number
  recentResults: Array<{
    id: string
    opponent: string
    teamScore: number
    opponentScore: number
    status: string
    date: string
  }>
  upcomingMatches: Match[]
  upcomingTrainings: Training[]
}

// ---------------------------------------------------------------------------
// Financeiro
// ---------------------------------------------------------------------------
export type TransactionType = 'income' | 'expense'
export type TransactionStatus = 'paid' | 'pending'

export interface FinanceTransaction {
  id: string
  teamId: string
  type: TransactionType
  category: string
  description: string
  amount: number
  date: string
  status: TransactionStatus
  supplierId?: string | null
  athleteId?: string | null
  createdAt: string
  athlete?: Athlete
  supplier?: Supplier
}

export type MembershipStatus = 'active' | 'inactive'

export interface Membership {
  id: string
  teamId: string
  athleteId: string
  amount: number
  dueDay: number
  status: MembershipStatus
  monthsPaid: string[]
  createdAt: string
  athlete?: Athlete
}

export interface Supplier {
  id: string
  teamId: string
  name: string
  category: string
  contact?: string | null
  phone?: string | null
  email?: string | null
  notes?: string | null
  createdAt: string
}

export interface FinanceSummary {
  totalIncome: number
  totalExpense: number
  balance: number
  pendingIncome: number
  pendingExpense: number
  monthlyData: Array<{ month: string; income: number; expense: number }>
  expenseByCategory: Array<{ category: string; amount: number }>
  incomeByCategory: Array<{ category: string; amount: number }>
}
