/**
 * Camada de dados client-side baseada em IndexedDB.
 *
 * Substitui o backend Prisma/SQLite + API routes para que o MVP rode
 * 100% no navegador — ideal para deploy estático na Vercel sem banco
 * de dados. Todas as operações de leitura/escrita acontecem no cliente.
 *
 * O helper `api()` (em @/lib/api) roteia as chamadas para este módulo.
 */
import { v4 as uuid } from 'uuid'
import type {
  Athlete,
  AppNotification,
  Match,
  PlayerStatistic,
  Profile,
  Role,
  Team,
  TeamMember,
  Training,
  TrainingAttendance,
  AttendanceStatus,
  MatchStatus,
  NotificationType,
  DashboardData,
  FinanceTransaction,
  FinanceSummary,
  Membership,
  Supplier,
  TransactionType,
  TransactionStatus,
  MembershipStatus,
} from '@/types'

// ---------------------------------------------------------------------------
// Configuração do banco
// ---------------------------------------------------------------------------
const DB_NAME = 'sportsflow'
const DB_VERSION = 2

const STORES = [
  'profiles',
  'teams',
  'teamMembers',
  'athletes',
  'trainings',
  'attendance',
  'matches',
  'statistics',
  'notifications',
  'financeTransactions',
  'memberships',
  'suppliers',
] as const

type StoreName = (typeof STORES)[number]

const CURRENT_PROFILE_KEY = 'sm_current_profile'

// ---------------------------------------------------------------------------
// Tipos internos (registros persistidos)
// ---------------------------------------------------------------------------
interface ProfileRecord extends Profile {
  password?: string | null
}

type TeamRecord = Team

type TeamMemberRecord = TeamMember

interface AthleteRecord {
  id: string
  profileId: string
  teamId: string
  position?: string | null
  jerseyNumber?: number | null
  birthDate?: string | null
  height?: number | null
  weight?: number | null
  createdAt: string
}

interface TrainingRecord {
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
}

interface AttendanceRecord {
  id: string
  trainingId: string
  athleteId: string
  status: AttendanceStatus
  notes?: string | null
  createdAt: string
}

interface MatchRecord {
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
}

interface StatRecord {
  id: string
  matchId: string
  athleteId: string
  minutesPlayed: number
  goals: number
  assists: number
  yellowCards: number
  redCards: number
  createdAt: string
}

interface FinanceTransactionRecord {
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
}

interface MembershipRecord {
  id: string
  teamId: string
  athleteId: string
  amount: number
  dueDay: number
  status: MembershipStatus
  monthsPaid: string[]
  createdAt: string
}

interface SupplierRecord {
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

// ---------------------------------------------------------------------------
// Acesso de baixo nível ao IndexedDB
// ---------------------------------------------------------------------------
let dbPromise: Promise<IDBDatabase> | null = null

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('profiles')) {
        const s = db.createObjectStore('profiles', { keyPath: 'id' })
        s.createIndex('email', 'email', { unique: false })
      }
      if (!db.objectStoreNames.contains('teams')) {
        const s = db.createObjectStore('teams', { keyPath: 'id' })
        s.createIndex('ownerId', 'ownerId', { unique: false })
      }
      if (!db.objectStoreNames.contains('teamMembers')) {
        const s = db.createObjectStore('teamMembers', { keyPath: 'id' })
        s.createIndex('teamId', 'teamId', { unique: false })
        s.createIndex('profileId', 'profileId', { unique: false })
      }
      if (!db.objectStoreNames.contains('athletes')) {
        const s = db.createObjectStore('athletes', { keyPath: 'id' })
        s.createIndex('teamId', 'teamId', { unique: false })
        s.createIndex('profileId', 'profileId', { unique: false })
      }
      if (!db.objectStoreNames.contains('trainings')) {
        const s = db.createObjectStore('trainings', { keyPath: 'id' })
        s.createIndex('teamId', 'teamId', { unique: false })
      }
      if (!db.objectStoreNames.contains('attendance')) {
        const s = db.createObjectStore('attendance', { keyPath: 'id' })
        s.createIndex('trainingId', 'trainingId', { unique: false })
        s.createIndex('athleteId', 'athleteId', { unique: false })
      }
      if (!db.objectStoreNames.contains('matches')) {
        const s = db.createObjectStore('matches', { keyPath: 'id' })
        s.createIndex('teamId', 'teamId', { unique: false })
        s.createIndex('status', 'status', { unique: false })
      }
      if (!db.objectStoreNames.contains('statistics')) {
        const s = db.createObjectStore('statistics', { keyPath: 'id' })
        s.createIndex('matchId', 'matchId', { unique: false })
        s.createIndex('athleteId', 'athleteId', { unique: false })
      }
      if (!db.objectStoreNames.contains('notifications')) {
        const s = db.createObjectStore('notifications', { keyPath: 'id' })
        s.createIndex('profileId', 'profileId', { unique: false })
      }
      if (!db.objectStoreNames.contains('financeTransactions')) {
        const s = db.createObjectStore('financeTransactions', { keyPath: 'id' })
        s.createIndex('teamId', 'teamId', { unique: false })
        s.createIndex('type', 'type', { unique: false })
        s.createIndex('status', 'status', { unique: false })
      }
      if (!db.objectStoreNames.contains('memberships')) {
        const s = db.createObjectStore('memberships', { keyPath: 'id' })
        s.createIndex('teamId', 'teamId', { unique: false })
        s.createIndex('athleteId', 'athleteId', { unique: false })
      }
      if (!db.objectStoreNames.contains('suppliers')) {
        const s = db.createObjectStore('suppliers', { keyPath: 'id' })
        s.createIndex('teamId', 'teamId', { unique: false })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

function reqToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

async function getAll<T = any>(store: StoreName): Promise<T[]> {
  const db = await openDB()
  const tx = db.transaction(store, 'readonly')
  return reqToPromise(tx.objectStore(store).getAll() as IDBRequest<T[]>)
}

async function getOne<T = any>(store: StoreName, id: string): Promise<T | undefined> {
  const db = await openDB()
  const tx = db.transaction(store, 'readonly')
  return reqToPromise(tx.objectStore(store).get(id) as IDBRequest<T | undefined>)
}

async function putOne<T = any>(store: StoreName, value: T): Promise<void> {
  const db = await openDB()
  const tx = db.transaction(store, 'readwrite')
  await reqToPromise(tx.objectStore(store).put(value as any))
  await txDone(tx)
}

async function bulkPut<T = any>(store: StoreName, values: T[]): Promise<void> {
  if (values.length === 0) return
  const db = await openDB()
  const tx = db.transaction(store, 'readwrite')
  const os = tx.objectStore(store)
  for (const v of values) await reqToPromise(os.put(v as any))
  await txDone(tx)
}

async function deleteOne(store: StoreName, id: string): Promise<void> {
  const db = await openDB()
  const tx = db.transaction(store, 'readwrite')
  await reqToPromise(tx.objectStore(store).delete(id))
  await txDone(tx)
}

async function getAllByIndex<T = any>(store: StoreName, index: string, value: any): Promise<T[]> {
  const db = await openDB()
  const tx = db.transaction(store, 'readonly')
  return reqToPromise(tx.objectStore(store).index(index).getAll(value) as IDBRequest<T[]>)
}

// ---------------------------------------------------------------------------
// Helpers de sessão / contexto
// ---------------------------------------------------------------------------
function publicProfile(p: ProfileRecord): Profile {
  const { password: _pw, ...safe } = p
  return safe
}

async function getCurrentProfileRecord(): Promise<ProfileRecord | undefined> {
  const profiles = await getAll<ProfileRecord>('profiles')
  const storedId =
    typeof localStorage !== 'undefined' ? localStorage.getItem(CURRENT_PROFILE_KEY) : null
  if (storedId) {
    const p = profiles.find((x) => x.id === storedId)
    if (p) return p
  }
  return profiles.find((x) => x.email === 'admin@clube.com')
}

async function getCurrentProfile(): Promise<Profile | null> {
  const p = await getCurrentProfileRecord()
  return p ? publicProfile(p) : null
}

async function getActiveTeamId(): Promise<string | null> {
  const profile = await getCurrentProfileRecord()
  if (profile) {
    const members = await getAllByIndex<TeamMemberRecord>('teamMembers', 'profileId', profile.id)
    if (members.length) return members[0].teamId
  }
  const teams = await getAll<TeamRecord>('teams')
  return teams[0]?.id ?? null
}

async function getActiveTeam(): Promise<Team | null> {
  const id = await getActiveTeamId()
  if (!id) return null
  const team = await getOne<TeamRecord>('teams', id)
  return team ?? null
}

function canManage(profile: Profile | null) {
  return profile?.role === 'admin' || profile?.role === 'coach'
}

// ---------------------------------------------------------------------------
// População de joins
// ---------------------------------------------------------------------------
async function profileMap(): Promise<Map<string, ProfileRecord>> {
  const list = await getAll<ProfileRecord>('profiles')
  return new Map(list.map((p) => [p.id, p]))
}

async function buildAthlete(
  a: AthleteRecord,
  pmap?: Map<string, ProfileRecord>,
  includeStats = false
): Promise<Athlete & { statistics?: PlayerStatistic[] }> {
  const profiles = pmap ?? (await profileMap())
  const teamId = a.teamId
  const team = (await getOne<TeamRecord>('teams', teamId)) ?? undefined
  const profile = profiles.get(a.profileId)
  const result: Athlete & { statistics?: PlayerStatistic[] } = {
    id: a.id,
    profileId: a.profileId,
    teamId: a.teamId,
    position: a.position ?? null,
    jerseyNumber: a.jerseyNumber ?? null,
    birthDate: a.birthDate ?? null,
    height: a.height ?? null,
    weight: a.weight ?? null,
    createdAt: a.createdAt,
    profile: profile ? publicProfile(profile) : undefined,
    team: team ?? undefined,
  }
  if (includeStats) {
    const stats = await getAllByIndex<StatRecord>('statistics', 'athleteId', a.id)
    result.statistics = await Promise.all(stats.map((s) => buildStat(s)))
  }
  return result
}

async function buildStat(s: StatRecord): Promise<PlayerStatistic> {
  const athlete = await getOne<AthleteRecord>('athletes', s.athleteId)
  const match = await getOne<MatchRecord>('matches', s.matchId)
  let athleteJoined: Athlete | undefined
  if (athlete) {
    athleteJoined = await buildAthlete(athlete)
  }
  return {
    id: s.id,
    matchId: s.matchId,
    athleteId: s.athleteId,
    minutesPlayed: s.minutesPlayed,
    goals: s.goals,
    assists: s.assists,
    yellowCards: s.yellowCards,
    redCards: s.redCards,
    createdAt: s.createdAt,
    athlete: athleteJoined,
    match: match
      ? {
          id: match.id,
          teamId: match.teamId,
          opponent: match.opponent,
          date: match.date,
          time: match.time,
          location: match.location,
          competition: match.competition,
          status: match.status,
          teamScore: match.teamScore,
          opponentScore: match.opponentScore,
          createdBy: match.createdBy,
          createdAt: match.createdAt,
        }
      : undefined,
  }
}

async function buildTraining(t: TrainingRecord): Promise<Training> {
  const team = await getOne<TeamRecord>('teams', t.teamId)
  const attendance = await getAllByIndex<AttendanceRecord>('attendance', 'trainingId', t.id)
  const pmap = await profileMap()
  const att: TrainingAttendance[] = []
  for (const rec of attendance) {
    const athlete = await getOne<AthleteRecord>('athletes', rec.athleteId)
    att.push({
      id: rec.id,
      trainingId: rec.trainingId,
      athleteId: rec.athleteId,
      status: rec.status,
      notes: rec.notes ?? null,
      createdAt: rec.createdAt,
      athlete: athlete ? await buildAthlete(athlete, pmap) : undefined,
    })
  }
  return {
    id: t.id,
    teamId: t.teamId,
    title: t.title,
    description: t.description ?? null,
    date: t.date,
    startTime: t.startTime,
    endTime: t.endTime,
    location: t.location ?? null,
    createdBy: t.createdBy ?? null,
    createdAt: t.createdAt,
    team: team ?? undefined,
    attendance: att,
  }
}

async function buildMatch(m: MatchRecord): Promise<Match> {
  const team = await getOne<TeamRecord>('teams', m.teamId)
  const stats = await getAllByIndex<StatRecord>('statistics', 'matchId', m.id)
  const pmap = await profileMap()
  const statistics: PlayerStatistic[] = []
  for (const s of stats) {
    const athlete = await getOne<AthleteRecord>('athletes', s.athleteId)
    statistics.push({
      id: s.id,
      matchId: s.matchId,
      athleteId: s.athleteId,
      minutesPlayed: s.minutesPlayed,
      goals: s.goals,
      assists: s.assists,
      yellowCards: s.yellowCards,
      redCards: s.redCards,
      createdAt: s.createdAt,
      athlete: athlete ? await buildAthlete(athlete, pmap) : undefined,
    })
  }
  return {
    id: m.id,
    teamId: m.teamId,
    opponent: m.opponent,
    date: m.date,
    time: m.time,
    location: m.location ?? null,
    competition: m.competition ?? null,
    status: m.status,
    teamScore: m.teamScore,
    opponentScore: m.opponentScore,
    createdBy: m.createdBy ?? null,
    createdAt: m.createdAt,
    team: team ?? undefined,
    statistics,
  }
}

// ---------------------------------------------------------------------------
// Seed — dados de demonstração (determinísticos)
// ---------------------------------------------------------------------------
function mulberry32(seed: number) {
  let t = seed
  return function () {
    t += 0x6d2b79f5
    let x = t
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

const POSITIONS = ['Goleiro', 'Zagueiro', 'Lateral', 'Volante', 'Meia', 'Atacante', 'Ponta']

const ATHLETE_NAMES = [
  'Arthur Silva',
  'Bruno Costa',
  'Caio Mendes',
  'Diego Alves',
  'Eduardo Lima',
  'Felipe Souza',
  'Gabriel Rocha',
  'Heitor Nunes',
  'Igor Martins',
  'João Pedro',
  'Kaio Fernandes',
  'Lucas Oliveira',
  'Marcelo Dias',
  'Natanael Cruz',
  'Otávio Pinto',
]

const TRAINING_TITLES = [
  'Treino tático',
  'Finalizações',
  'Físico',
  'Posse de bola',
  'Bola parada',
  'Coletivo',
]

const OPPONENTS = [
  'Rivais FC',
  'União Esporte',
  'Atlético Norte',
  'Sport Sul',
  'Brilhante EC',
  'Leões da Serra',
]

const STATUS_OPTS: AttendanceStatus[] = ['present', 'absent', 'justified']

function formatMonthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

let seedingPromise: Promise<void> | null = null

export async function ensureSeeded(): Promise<void> {
  if (seedingPromise) return seedingPromise
  seedingPromise = (async () => {
    const existing = await getAll<ProfileRecord>('profiles')
    if (existing.length > 0) return
    await runSeed()
  })()
  return seedingPromise
}

async function runSeed(): Promise<void> {
  const rnd = mulberry32(42)
  const now = new Date()
  const iso = (d: Date) => d.toISOString()

  const admin: ProfileRecord = {
    id: uuid(),
    email: 'admin@clube.com',
    name: 'Carlos Administrador',
    role: 'admin',
    avatarUrl: null,
    password: null,
    createdAt: iso(now),
  }
  const coach: ProfileRecord = {
    id: uuid(),
    email: 'tecnico@clube.com',
    name: 'Treinador Teodoro',
    role: 'coach',
    avatarUrl: null,
    password: null,
    createdAt: iso(now),
  }

  const athleteProfiles: ProfileRecord[] = ATHLETE_NAMES.map((name, i) => ({
    id: uuid(),
    email: `atleta${i + 1}@clube.com`,
    name,
    role: 'athlete',
    avatarUrl: null,
    password: null,
    createdAt: iso(now),
  }))

  const team: TeamRecord = {
    id: uuid(),
    name: 'Clube Atlético Estrela',
    sport: 'Futebol',
    logoUrl: null,
    description: 'Equipe principal do Clube Atlético Estrela. Fundada em 1985.',
    ownerId: admin.id,
    createdAt: iso(now),
  }

  const members: TeamMemberRecord[] = [
    { id: uuid(), teamId: team.id, profileId: admin.id, role: 'admin', createdAt: iso(now) },
    { id: uuid(), teamId: team.id, profileId: coach.id, role: 'coach', createdAt: iso(now) },
    ...athleteProfiles.map((p) => ({
      id: uuid(),
      teamId: team.id,
      profileId: p.id,
      role: 'athlete' as Role,
      createdAt: iso(now),
    })),
  ]

  const athletes: AthleteRecord[] = athleteProfiles.map((p, i) => ({
    id: uuid(),
    profileId: p.id,
    teamId: team.id,
    position: POSITIONS[i % POSITIONS.length],
    jerseyNumber: i + 1,
    birthDate: iso(new Date(1995 + (i % 10), i % 12, (i % 27) + 1)),
    height: 1.7 + (i % 5) * 0.04,
    weight: 65 + (i % 15),
    createdAt: iso(now),
  }))

  // Treinos: 8 distribuídos ao redor de hoje
  const trainings: TrainingRecord[] = []
  for (let i = 0; i < 8; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() + (i - 2))
    trainings.push({
      id: uuid(),
      teamId: team.id,
      title: TRAINING_TITLES[i % TRAINING_TITLES.length],
      description: 'Foco em transição ofensiva e finalização.',
      date: iso(d),
      startTime: '18:00',
      endTime: '19:30',
      location: 'CT Estrela — Campo 1',
      createdBy: coach.id,
      createdAt: iso(now),
    })
  }

  // Presença em treinos passados
  const attendance: AttendanceRecord[] = []
  for (const tr of trainings) {
    if (new Date(tr.date) < now) {
      for (const a of athletes) {
        const r = rnd()
        const status = r > 0.2 ? 'present' : r > 0.1 ? 'absent' : 'justified'
        attendance.push({
          id: uuid(),
          trainingId: tr.id,
          athleteId: a.id,
          status,
          notes: null,
          createdAt: iso(now),
        })
      }
    }
  }

  // Jogos: 8 ao redor de hoje
  const matches: MatchRecord[] = []
  for (let i = 0; i < 8; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() + (i - 4) * 5)
    const past = d < now
    const teamScore = past ? Math.floor(rnd() * 4) : 0
    const oppScore = past ? Math.floor(rnd() * 3) : 0
    matches.push({
      id: uuid(),
      teamId: team.id,
      opponent: OPPONENTS[i % OPPONENTS.length],
      date: iso(d),
      time: '16:00',
      location: i % 2 === 0 ? 'Estádio Central' : 'Fora de casa',
      competition: 'Campeonato Regional',
      status: past ? 'finished' : 'scheduled',
      teamScore,
      opponentScore: oppScore,
      createdBy: coach.id,
      createdAt: iso(now),
    })
  }

  // Estatísticas dos jogos finalizados
  const statistics: StatRecord[] = []
  for (const m of matches) {
    if (new Date(m.date) < now) {
      for (const a of athletes) {
        statistics.push({
          id: uuid(),
          matchId: m.id,
          athleteId: a.id,
          minutesPlayed: 30 + Math.floor(rnd() * 60),
          goals: rnd() > 0.8 ? Math.floor(rnd() * 2) + 1 : 0,
          assists: rnd() > 0.75 ? 1 : 0,
          yellowCards: rnd() > 0.85 ? 1 : 0,
          redCards: rnd() > 0.97 ? 1 : 0,
          createdAt: iso(now),
        })
      }
    }
  }

  // Notificações
  const buildNotif = (
    profileId: string,
    title: string,
    message: string,
    type: NotificationType
  ): AppNotification => ({
    id: uuid(),
    profileId,
    title,
    message,
    type,
    read: false,
    createdAt: iso(now),
  })
  const notifications: AppNotification[] = [
    buildNotif(coach.id, 'Treino confirmado', 'O treino de hoje acontece às 18:00 no CT Estrela.', 'training'),
    buildNotif(coach.id, 'Próximo jogo', 'Jogo contra Rivais FC neste sábado.', 'match'),
    buildNotif(admin.id, 'Novo atleta cadastrado', 'Otávio Pinto foi adicionado ao elenco.', 'success'),
    ...athleteProfiles.map((a) =>
      buildNotif(a.id, 'Bem-vindo à equipe!', 'Confira a agenda de treinos na plataforma.', 'info')
    ),
  ]

  // ---------- Financeiro: Fornecedores ----------
  const supplierCats = ['Uniformes', 'Transporte', 'Alimentação', 'Material Esportivo', 'Arbitragem']
  const suppliers: SupplierRecord[] = [
    { id: uuid(), teamId: team.id, name: 'Esporte Uniformes LTDA', category: 'Uniformes', contact: 'Marcos', phone: '(11) 3322-1100', email: 'contato@esporteuniformes.com', notes: 'Fornecedor de uniformes desde 2020.', createdAt: iso(now) },
    { id: uuid(), teamId: team.id, name: 'Viação TransEsporte', category: 'Transporte', contact: 'Ana Paula', phone: '(11) 2244-5500', email: 'viagens@transesporte.com', notes: 'Transporte para jogos fora.', createdAt: iso(now) },
    { id: uuid(), teamId: team.id, name: 'SupreNutri Esportiva', category: 'Alimentação', contact: 'Dr. Rui', phone: '(11) 9988-7766', email: 'nutri@suprenutri.com', notes: 'Suplementos e lanches pós-jogo.', createdAt: iso(now) },
  ]
  void supplierCats
  const supplierIds = suppliers.map((s) => s.id)

  // ---------- Financeiro: Transações ----------
  const finTransactions: FinanceTransactionRecord[] = []
  for (let i = 0; i < athletes.length; i++) {
    const a = athletes[i]
    for (let m = 0; m < 4; m++) {
      const d = new Date(now)
      d.setMonth(d.getMonth() - m)
      d.setDate(10)
      const paid = rnd() > 0.15
      finTransactions.push({
        id: uuid(),
        teamId: team.id,
        type: 'income',
        category: 'Mensalidade',
        description: `Mensalidade ${a.profile ? '' : ''} — ${formatMonthKey(d)}`,
        amount: 150 + (i % 3) * 25,
        date: iso(d),
        status: paid ? 'paid' : 'pending',
        athleteId: i < 12 ? a.id : null,
        supplierId: null,
        createdAt: iso(now),
      })
    }
  }
  const expenses: Array<[string, number, string | null]> = [
    ['Uniformes', 2000, supplierIds[0]],
    ['Transporte', 800, supplierIds[1]],
    ['Alimentação', 550, supplierIds[2]],
    ['Material Esportivo', 430, null],
    ['Arbitragem', 600, null],
    ['Uniformes', 1200, supplierIds[0]],
  ]
  for (let i = 0; i < expenses.length; i++) {
    const d = new Date(now)
    d.setMonth(d.getMonth() - (i % 3))
    d.setDate(5 + i * 3)
    finTransactions.push({
      id: uuid(),
      teamId: team.id,
      type: 'expense',
      category: expenses[i][0],
      description: `Pagamento — ${expenses[i][0]} (#${i + 1})`,
      amount: expenses[i][1],
      date: iso(d),
      status: 'paid',
      athleteId: null,
      supplierId: expenses[i][2],
      createdAt: iso(now),
    })
  }
  // patrocínio
  finTransactions.push({
    id: uuid(), teamId: team.id, type: 'income', category: 'Patrocínio',
    description: 'Patrocínio mensal — Mercado do Bairro', amount: 3000,
    date: iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    status: 'paid', athleteId: null, supplierId: null, createdAt: iso(now),
  })

  // ---------- Financeiro: Mensalidades ----------
  const memberships: MembershipRecord[] = athletes.slice(0, 12).map((a, i) => {
    const paid: string[] = []
    for (let m = 0; m < 3; m++) {
      const d = new Date(now)
      d.setMonth(d.getMonth() - m)
      if (rnd() > 0.2) paid.push(formatMonthKey(d))
    }
    void i
    return {
      id: uuid(),
      teamId: team.id,
      athleteId: a.id,
      amount: 150 + (i % 3) * 25,
      dueDay: 10,
      status: 'active',
      monthsPaid: paid,
      createdAt: iso(now),
    }
  })

  // Persistência
  await bulkPut('profiles', [admin, coach, ...athleteProfiles])
  await bulkPut('teams', [team])
  await bulkPut('teamMembers', members)
  await bulkPut('athletes', athletes)
  await bulkPut('trainings', trainings)
  await bulkPut('attendance', attendance)
  await bulkPut('matches', matches)
  await bulkPut('statistics', statistics)
  await bulkPut('notifications', notifications)
  await bulkPut('suppliers', suppliers)
  await bulkPut('financeTransactions', finTransactions)
  await bulkPut('memberships', memberships)

  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(CURRENT_PROFILE_KEY, admin.id)
  }
}

// ---------------------------------------------------------------------------
// Operações de negócio (espelham as antigas API routes)
// ---------------------------------------------------------------------------
export async function opGetMe() {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  const activeTeam = await getActiveTeam()
  return { profile, activeTeam }
}

export async function opLogin() {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  const activeTeam = await getActiveTeam()
  return { profile, activeTeam }
}

export async function opGetDashboard(): Promise<DashboardData> {
  await ensureSeeded()
  const teamId = await getActiveTeamId()
  if (!teamId) throw new Error('Sem equipe ativa')
  const now = new Date()

  const allAthletes = await getAllByIndex<AthleteRecord>('athletes', 'teamId', teamId)
  const allTrainings = await getAllByIndex<TrainingRecord>('trainings', 'teamId', teamId)
  const allMatches = await getAllByIndex<MatchRecord>('matches', 'teamId', teamId)

  const upcomingMatches = allMatches
    .filter((m) => new Date(m.date) >= now && m.status === 'scheduled')
    .sort((a, b) => +new Date(a.date) - +new Date(b.date))
    .slice(0, 5)
  const upcomingTrainings = allTrainings
    .filter((t) => new Date(t.date) >= now)
    .sort((a, b) => +new Date(a.date) - +new Date(b.date))
    .slice(0, 5)
  const finishedMatches = allMatches
    .filter((m) => m.status === 'finished')
    .sort((a, b) => +new Date(b.date) - +new Date(a.date))
    .slice(0, 6)

  const wins = finishedMatches.filter((m) => m.teamScore > m.opponentScore).length
  const draws = finishedMatches.filter((m) => m.teamScore === m.opponentScore).length
  const losses = finishedMatches.filter((m) => m.teamScore < m.opponentScore).length

  const nextMatch = upcomingMatches[0] ? await buildMatch(upcomingMatches[0]) : undefined
  const nextTraining = upcomingTrainings[0] ? await buildTraining(upcomingTrainings[0]) : undefined

  return {
    nextMatch,
    nextTraining,
    athletesCount: allAthletes.length,
    matchesPlayed: finishedMatches.length,
    wins,
    draws,
    losses,
    recentResults: finishedMatches.map((m) => ({
      id: m.id,
      opponent: m.opponent,
      teamScore: m.teamScore,
      opponentScore: m.opponentScore,
      status: m.status,
      date: m.date,
    })),
    upcomingMatches: await Promise.all(upcomingMatches.map(buildMatch)),
    upcomingTrainings: await Promise.all(upcomingTrainings.map(buildTraining)),
  }
}

export async function opListAthletes(search: string, position: string): Promise<Athlete[]> {
  await ensureSeeded()
  const teamId = await getActiveTeamId()
  if (!teamId) return []
  const list = await getAllByIndex<AthleteRecord>('athletes', 'teamId', teamId)
  const pmap = await profileMap()
  let result = await Promise.all(list.map((a) => buildAthlete(a, pmap)))
  if (search) {
    const s = search.toLowerCase()
    result = result.filter((a) => a.profile?.name?.toLowerCase().includes(s))
  }
  if (position) result = result.filter((a) => a.position === position)
  result.sort((a, b) => (a.jerseyNumber ?? 999) - (b.jerseyNumber ?? 999))
  return result
}

export async function opGetAthlete(id: string) {
  await ensureSeeded()
  const a = await getOne<AthleteRecord>('athletes', id)
  if (!a) throw new Error('Atleta não encontrado.')
  return buildAthlete(a, undefined, true)
}

export async function opCreateAthlete(input: {
  name: string
  email: string
  position?: string | null
  jerseyNumber?: number | null
  birthDate?: string | null
  height?: number | null
  weight?: number | null
}): Promise<Athlete> {
  await ensureSeeded()
  const teamId = await getActiveTeamId()
  if (!teamId) throw new Error('Sem equipe ativa')
  const email = input.email.trim().toLowerCase()
  const profiles = await getAll<ProfileRecord>('profiles')
  if (profiles.some((p) => p.email === email)) throw new Error('E-mail já cadastrado')
  const now = new Date().toISOString()
  const profile: ProfileRecord = {
    id: uuid(),
    email,
    name: input.name,
    role: 'athlete',
    avatarUrl: null,
    password: null,
    createdAt: now,
  }
  const member: TeamMemberRecord = {
    id: uuid(),
    teamId,
    profileId: profile.id,
    role: 'athlete',
    createdAt: now,
  }
  const athlete: AthleteRecord = {
    id: uuid(),
    profileId: profile.id,
    teamId,
    position: input.position ?? null,
    jerseyNumber: input.jerseyNumber ?? null,
    birthDate: input.birthDate ? new Date(input.birthDate).toISOString() : null,
    height: input.height ?? null,
    weight: input.weight ?? null,
    createdAt: now,
  }
  await putOne('profiles', profile)
  await putOne('teamMembers', member)
  await putOne('athletes', athlete)
  return buildAthlete(athlete)
}

export async function opUpdateAthlete(
  id: string,
  input: {
    name?: string
    position?: string | null
    jerseyNumber?: number | null
    birthDate?: string | null
    height?: number | null
    weight?: number | null
  }
): Promise<Athlete> {
  await ensureSeeded()
  const a = await getOne<AthleteRecord>('athletes', id)
  if (!a) throw new Error('Atleta não encontrado.')
  if (input.name !== undefined) {
    const profile = await getOne<ProfileRecord>('profiles', a.profileId)
    if (profile) {
      await putOne('profiles', { ...profile, name: input.name })
    }
  }
  const updated: AthleteRecord = {
    ...a,
    position: input.position !== undefined ? input.position ?? null : a.position,
    jerseyNumber: input.jerseyNumber !== undefined ? input.jerseyNumber ?? null : a.jerseyNumber,
    birthDate: input.birthDate !== undefined ? (input.birthDate ? new Date(input.birthDate).toISOString() : null) : a.birthDate,
    height: input.height !== undefined ? input.height ?? null : a.height,
    weight: input.weight !== undefined ? input.weight ?? null : a.weight,
  }
  await putOne('athletes', updated)
  return buildAthlete(updated)
}

export async function opDeleteAthlete(id: string): Promise<void> {
  await ensureSeeded()
  const a = await getOne<AthleteRecord>('athletes', id)
  if (!a) throw new Error('Atleta não encontrado.')
  // remove estatísticas e presenças vinculadas
  const stats = await getAllByIndex<StatRecord>('statistics', 'athleteId', a.id)
  const att = await getAllByIndex<AttendanceRecord>('attendance', 'athleteId', a.id)
  for (const s of stats) await deleteOne('statistics', s.id)
  for (const r of att) await deleteOne('attendance', r.id)
  await deleteOne('athletes', id)
  const members = await getAllByIndex<TeamMemberRecord>('teamMembers', 'profileId', a.profileId)
  for (const m of members) await deleteOne('teamMembers', m.id)
  await deleteOne('profiles', a.profileId)
}

// ---- Treinos ----
export async function opListTrainings(month?: string): Promise<Training[]> {
  await ensureSeeded()
  const teamId = await getActiveTeamId()
  if (!teamId) return []
  let list = await getAllByIndex<TrainingRecord>('trainings', 'teamId', teamId)
  if (month) {
    const [y, m] = month.split('-').map(Number)
    const start = new Date(y, m - 1, 1).getTime()
    const end = new Date(y, m, 1).getTime()
    list = list.filter((t) => {
      const ts = new Date(t.date).getTime()
      return ts >= start && ts < end
    })
  }
  list.sort((a, b) => +new Date(a.date) - +new Date(b.date))
  return Promise.all(list.map(buildTraining))
}

export async function opGetTraining(id: string): Promise<Training> {
  await ensureSeeded()
  const t = await getOne<TrainingRecord>('trainings', id)
  if (!t) throw new Error('Treino não encontrado.')
  return buildTraining(t)
}

export async function opCreateTraining(input: {
  title: string
  description?: string | null
  date: string
  startTime: string
  endTime: string
  location?: string | null
}): Promise<Training> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const teamId = await getActiveTeamId()
  if (!teamId) throw new Error('Sem equipe ativa')
  const now = new Date().toISOString()
  const rec: TrainingRecord = {
    id: uuid(),
    teamId,
    title: input.title,
    description: input.description ?? null,
    date: new Date(input.date).toISOString(),
    startTime: input.startTime,
    endTime: input.endTime,
    location: input.location ?? null,
    createdBy: profile?.id ?? null,
    createdAt: now,
  }
  await putOne('trainings', rec)
  await notifyAthletes(teamId, 'Novo treino', `${input.title} — ${new Date(input.date).toLocaleDateString('pt-BR')} às ${input.startTime}`, 'training')
  return buildTraining(rec)
}

export async function opUpdateTraining(
  id: string,
  input: Partial<{
    title: string
    description: string | null
    date: string
    startTime: string
    endTime: string
    location: string | null
  }>
): Promise<Training> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const t = await getOne<TrainingRecord>('trainings', id)
  if (!t) throw new Error('Treino não encontrado.')
  const updated: TrainingRecord = {
    ...t,
    title: input.title !== undefined ? input.title : t.title,
    description: input.description !== undefined ? input.description : t.description,
    date: input.date !== undefined ? new Date(input.date).toISOString() : t.date,
    startTime: input.startTime !== undefined ? input.startTime : t.startTime,
    endTime: input.endTime !== undefined ? input.endTime : t.endTime,
    location: input.location !== undefined ? input.location : t.location,
  }
  await putOne('trainings', updated)
  return buildTraining(updated)
}

export async function opDeleteTraining(id: string): Promise<void> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const att = await getAllByIndex<AttendanceRecord>('attendance', 'trainingId', id)
  for (const a of att) await deleteOne('attendance', a.id)
  await deleteOne('trainings', id)
}

export async function opSaveAttendance(
  trainingId: string,
  list: Array<{ athleteId: string; status: AttendanceStatus; notes?: string | null }>
): Promise<void> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const existing = await getAllByIndex<AttendanceRecord>('attendance', 'trainingId', trainingId)
  const byAthlete = new Map(existing.map((e) => [e.athleteId, e]))
  for (const item of list) {
    const rec = byAthlete.get(item.athleteId)
    if (rec) {
      await putOne('attendance', { ...rec, status: item.status, notes: item.notes ?? null })
    } else {
      await putOne('attendance', {
        id: uuid(),
        trainingId,
        athleteId: item.athleteId,
        status: item.status,
        notes: item.notes ?? null,
        createdAt: new Date().toISOString(),
      })
    }
  }
}

// ---- Jogos ----
export async function opListMatches(status?: string): Promise<Match[]> {
  await ensureSeeded()
  const teamId = await getActiveTeamId()
  if (!teamId) return []
  let list = await getAllByIndex<MatchRecord>('matches', 'teamId', teamId)
  if (status) list = list.filter((m) => m.status === status)
  list.sort((a, b) => +new Date(b.date) - +new Date(a.date))
  return Promise.all(list.map(buildMatch))
}

export async function opGetMatch(id: string): Promise<Match> {
  await ensureSeeded()
  const m = await getOne<MatchRecord>('matches', id)
  if (!m) throw new Error('Jogo não encontrado.')
  return buildMatch(m)
}

export async function opCreateMatch(input: {
  opponent: string
  date: string
  time: string
  location?: string | null
  competition?: string | null
}): Promise<Match> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const teamId = await getActiveTeamId()
  if (!teamId) throw new Error('Sem equipe ativa')
  const now = new Date().toISOString()
  const rec: MatchRecord = {
    id: uuid(),
    teamId,
    opponent: input.opponent,
    date: new Date(input.date).toISOString(),
    time: input.time,
    location: input.location ?? null,
    competition: input.competition ?? null,
    status: 'scheduled',
    teamScore: 0,
    opponentScore: 0,
    createdBy: profile?.id ?? null,
    createdAt: now,
  }
  await putOne('matches', rec)
  await notifyAthletes(teamId, 'Novo jogo agendado', `${input.opponent} — ${new Date(input.date).toLocaleDateString('pt-BR')} às ${input.time}`, 'match')
  return buildMatch(rec)
}

export async function opUpdateMatch(
  id: string,
  input: Partial<{
    opponent: string
    date: string
    time: string
    location: string | null
    competition: string | null
    status: MatchStatus
    teamScore: number
    opponentScore: number
  }>
): Promise<Match> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const m = await getOne<MatchRecord>('matches', id)
  if (!m) throw new Error('Jogo não encontrado.')
  const updated: MatchRecord = {
    ...m,
    opponent: input.opponent !== undefined ? input.opponent : m.opponent,
    date: input.date !== undefined ? new Date(input.date).toISOString() : m.date,
    time: input.time !== undefined ? input.time : m.time,
    location: input.location !== undefined ? input.location : m.location,
    competition: input.competition !== undefined ? input.competition : m.competition,
    status: input.status !== undefined ? input.status : m.status,
    teamScore: input.teamScore !== undefined ? input.teamScore : m.teamScore,
    opponentScore: input.opponentScore !== undefined ? input.opponentScore : m.opponentScore,
  }
  await putOne('matches', updated)
  if (input.status === 'finished' && m.status !== 'finished') {
    await notifyAthletes(updated.teamId, 'Resultado registrado', `${updated.opponent} ${updated.teamScore} x ${updated.opponentScore}`, 'match')
  }
  return buildMatch(updated)
}

export async function opDeleteMatch(id: string): Promise<void> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const stats = await getAllByIndex<StatRecord>('statistics', 'matchId', id)
  for (const s of stats) await deleteOne('statistics', s.id)
  await deleteOne('matches', id)
}

export async function opSaveMatchStats(
  matchId: string,
  list: Array<{
    athleteId: string
    minutesPlayed: number
    goals: number
    assists: number
    yellowCards: number
    redCards: number
  }>
): Promise<void> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const existing = await getAllByIndex<StatRecord>('statistics', 'matchId', matchId)
  const byAthlete = new Map(existing.map((e) => [e.athleteId, e]))
  for (const item of list) {
    const rec = byAthlete.get(item.athleteId)
    if (rec) {
      await putOne('statistics', {
        ...rec,
        minutesPlayed: item.minutesPlayed,
        goals: item.goals,
        assists: item.assists,
        yellowCards: item.yellowCards,
        redCards: item.redCards,
      })
    } else {
      await putOne('statistics', {
        id: uuid(),
        matchId,
        athleteId: item.athleteId,
        minutesPlayed: item.minutesPlayed,
        goals: item.goals,
        assists: item.assists,
        yellowCards: item.yellowCards,
        redCards: item.redCards,
        createdAt: new Date().toISOString(),
      })
    }
  }
}

export async function opGetMatchStats(matchId: string): Promise<PlayerStatistic[]> {
  await ensureSeeded()
  const stats = await getAllByIndex<StatRecord>('statistics', 'matchId', matchId)
  return Promise.all(stats.map(buildStat))
}

// ---- Estatísticas agregadas ----
export async function opGetTeamStatistics() {
  await ensureSeeded()
  const teamId = await getActiveTeamId()
  if (!teamId) throw new Error('Sem equipe ativa')

  const athletes = await getAllByIndex<AthleteRecord>('athletes', 'teamId', teamId)
  const pmap = await profileMap()
  const stats = await getAll<StatRecord>('statistics')

  const ranking = await Promise.all(
    athletes.map(async (a) => {
      const athleteStats = stats.filter((s) => s.athleteId === a.id)
      const profile = pmap.get(a.profileId)
      return {
        athleteId: a.id,
        name: profile?.name ?? 'Atleta',
        position: a.position,
        jerseyNumber: a.jerseyNumber,
        matches: athleteStats.length,
        goals: athleteStats.reduce((sum, s) => sum + s.goals, 0),
        assists: athleteStats.reduce((sum, s) => sum + s.assists, 0),
        yellowCards: athleteStats.reduce((sum, s) => sum + s.yellowCards, 0),
        redCards: athleteStats.reduce((sum, s) => sum + s.redCards, 0),
        minutesPlayed: athleteStats.reduce((sum, s) => sum + s.minutesPlayed, 0),
      }
    })
  )
  ranking.sort((x, y) => y.goals - x.goals || y.assists - x.assists)

  const matches = (await getAllByIndex<MatchRecord>('matches', 'teamId', teamId))
    .filter((m) => m.status === 'finished')
    .sort((a, b) => +new Date(a.date) - +new Date(b.date))
  const wins = matches.filter((m) => m.teamScore > m.opponentScore).length
  const draws = matches.filter((m) => m.teamScore === m.opponentScore).length
  const losses = matches.filter((m) => m.teamScore < m.opponentScore).length

  const goalsEvolution = matches.map((m) => ({
    label: `${m.opponent} (${new Date(m.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })})`,
    goals: m.teamScore,
    conceded: m.opponentScore,
  }))

  return {
    ranking,
    teamPerformance: {
      played: matches.length,
      wins,
      draws,
      losses,
      goalsFor: matches.reduce((s, m) => s + m.teamScore, 0),
      goalsAgainst: matches.reduce((s, m) => s + m.opponentScore, 0),
    },
    goalsEvolution,
  }
}

export async function opGetAthleteStatistics(athleteId: string) {
  await ensureSeeded()
  const stats = await getAllByIndex<StatRecord>('statistics', 'athleteId', athleteId)
  const built = await Promise.all(stats.map(buildStat))
  const totals = {
    matches: built.length,
    goals: built.reduce((s, x) => s + x.goals, 0),
    assists: built.reduce((s, x) => s + x.assists, 0),
    yellowCards: built.reduce((s, x) => s + x.yellowCards, 0),
    redCards: built.reduce((s, x) => s + x.redCards, 0),
    minutesPlayed: built.reduce((s, x) => s + x.minutesPlayed, 0),
  }
  return { totals, stats: built }
}

// ---- Notificações ----
export async function opListNotifications(): Promise<AppNotification[]> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!profile) return []
  const list = await getAllByIndex<AppNotification>('notifications', 'profileId', profile.id)
  return list.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
}

export async function opMarkNotification(id: string, read: boolean): Promise<void> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!profile) throw new Error('Não autenticado')
  const n = await getOne<AppNotification>('notifications', id)
  if (!n || n.profileId !== profile.id) return
  await putOne('notifications', { ...n, read })
}

export async function opDeleteNotification(id: string): Promise<void> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!profile) throw new Error('Não autenticado')
  const n = await getOne<AppNotification>('notifications', id)
  if (!n || n.profileId !== profile.id) return
  await deleteOne('notifications', id)
}

export async function opMarkAllNotificationsRead(): Promise<void> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!profile) throw new Error('Não autenticado')
  const list = await getAllByIndex<AppNotification>('notifications', 'profileId', profile.id)
  for (const n of list) {
    if (!n.read) await putOne('notifications', { ...n, read: true })
  }
}

// ---- Perfil ----
export async function opGetProfile(): Promise<Profile> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!profile) throw new Error('Não autenticado')
  return profile
}

export async function opUpdateProfile(input: { name?: string; avatarUrl?: string }): Promise<Profile> {
  await ensureSeeded()
  const rec = await getCurrentProfileRecord()
  if (!rec) throw new Error('Não autenticado')
  const updated: ProfileRecord = {
    ...rec,
    name: input.name !== undefined ? input.name : rec.name,
    avatarUrl: input.avatarUrl !== undefined ? input.avatarUrl : rec.avatarUrl,
  }
  await putOne('profiles', updated)
  return publicProfile(updated)
}

// ---- Equipes ----
export async function opListTeams(): Promise<Team[]> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!profile) return []
  const members = await getAllByIndex<TeamMemberRecord>('teamMembers', 'profileId', profile.id)
  const teams: Team[] = []
  for (const m of members) {
    const t = await getOne<TeamRecord>('teams', m.teamId)
    if (t) teams.push(t)
  }
  return teams
}

export async function opCreateTeam(input: { name: string; sport?: string; description?: string }): Promise<Team> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!profile) throw new Error('Não autenticado')
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const now = new Date().toISOString()
  const team: TeamRecord = {
    id: uuid(),
    name: input.name,
    sport: input.sport || 'Futebol',
    logoUrl: null,
    description: input.description ?? null,
    ownerId: profile.id,
    createdAt: now,
  }
  await putOne('teams', team)
  await putOne('teamMembers', { id: uuid(), teamId: team.id, profileId: profile.id, role: 'admin', createdAt: now })
  return team
}

// ---- Usuários (membros da equipe) ----
export async function opListUsers() {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!profile) throw new Error('Não autenticado')
  if (profile.role !== 'admin') throw new Error('Sem permissão.')
  const teamId = await getActiveTeamId()
  if (!teamId) return []
  const members = await getAllByIndex<TeamMemberRecord>('teamMembers', 'teamId', teamId)
  members.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt))
  const result = []
  for (const m of members) {
    const p = await getOne<ProfileRecord>('profiles', m.profileId)
    if (p) result.push({ ...publicProfile(p), memberRole: m.role, joinedAt: m.createdAt })
  }
  return result
}

export async function opUpdateUserRole(profileId: string, role: string): Promise<void> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!profile) throw new Error('Não autenticado')
  if (profile.role !== 'admin') throw new Error('Sem permissão.')
  if (!['admin', 'coach', 'athlete'].includes(role)) throw new Error('Role inválido.')
  const teamId = await getActiveTeamId()
  if (!teamId) return
  const members = await getAllByIndex<TeamMemberRecord>('teamMembers', 'teamId', teamId)
  const m = members.find((x) => x.profileId === profileId)
  if (m) await putOne('teamMembers', { ...m, role: role as Role })
}

// ---------------------------------------------------------------------------
// Financeiro — operações
// ---------------------------------------------------------------------------
async function buildFinanceTransaction(
  r: FinanceTransactionRecord
): Promise<FinanceTransaction> {
  const pmap = await profileMap()
  let athlete: Athlete | undefined
  if (r.athleteId) {
    const a = await getOne<AthleteRecord>('athletes', r.athleteId)
    if (a) athlete = await buildAthlete(a, pmap)
  }
  let supplier: Supplier | undefined
  if (r.supplierId) {
    const s = await getOne<SupplierRecord>('suppliers', r.supplierId)
    if (s) supplier = s
  }
  return {
    id: r.id,
    teamId: r.teamId,
    type: r.type,
    category: r.category,
    description: r.description,
    amount: r.amount,
    date: r.date,
    status: r.status,
    supplierId: r.supplierId ?? null,
    athleteId: r.athleteId ?? null,
    createdAt: r.createdAt,
    athlete,
    supplier,
  }
}

export async function opListFinanceTransactions(type?: string): Promise<FinanceTransaction[]> {
  await ensureSeeded()
  const teamId = await getActiveTeamId()
  if (!teamId) return []
  let list = await getAllByIndex<FinanceTransactionRecord>('financeTransactions', 'teamId', teamId)
  if (type && type !== 'all') list = list.filter((t) => t.type === type)
  list.sort((a, b) => +new Date(b.date) - +new Date(a.date))
  return Promise.all(list.map(buildFinanceTransaction))
}

export async function opCreateFinanceTransaction(input: {
  type: TransactionType
  category: string
  description: string
  amount: number
  date: string
  status: TransactionStatus
  supplierId?: string | null
  athleteId?: string | null
}): Promise<FinanceTransaction> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const teamId = await getActiveTeamId()
  if (!teamId) throw new Error('Sem equipe ativa')
  const rec: FinanceTransactionRecord = {
    id: uuid(),
    teamId,
    type: input.type,
    category: input.category,
    description: input.description,
    amount: input.amount,
    date: new Date(input.date).toISOString(),
    status: input.status,
    supplierId: input.supplierId ?? null,
    athleteId: input.athleteId ?? null,
    createdAt: new Date().toISOString(),
  }
  await putOne('financeTransactions', rec)
  return buildFinanceTransaction(rec)
}

export async function opUpdateFinanceTransaction(
  id: string,
  input: Partial<{
    type: TransactionType
    category: string
    description: string
    amount: number
    date: string
    status: TransactionStatus
    supplierId: string | null
    athleteId: string | null
  }>
): Promise<FinanceTransaction> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const r = await getOne<FinanceTransactionRecord>('financeTransactions', id)
  if (!r) throw new Error('Transação não encontrada.')
  const updated: FinanceTransactionRecord = {
    ...r,
    type: input.type !== undefined ? input.type : r.type,
    category: input.category !== undefined ? input.category : r.category,
    description: input.description !== undefined ? input.description : r.description,
    amount: input.amount !== undefined ? input.amount : r.amount,
    date: input.date !== undefined ? new Date(input.date).toISOString() : r.date,
    status: input.status !== undefined ? input.status : r.status,
    supplierId: input.supplierId !== undefined ? input.supplierId : r.supplierId,
    athleteId: input.athleteId !== undefined ? input.athleteId : r.athleteId,
  }
  await putOne('financeTransactions', updated)
  return buildFinanceTransaction(updated)
}

export async function opDeleteFinanceTransaction(id: string): Promise<void> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  await deleteOne('financeTransactions', id)
}

export async function opGetFinanceSummary(): Promise<FinanceSummary> {
  await ensureSeeded()
  const teamId = await getActiveTeamId()
  if (!teamId) throw new Error('Sem equipe ativa')
  const list = await getAllByIndex<FinanceTransactionRecord>('financeTransactions', 'teamId', teamId)

  let totalIncome = 0, totalExpense = 0, pendingIncome = 0, pendingExpense = 0
  const monthlyMap: Record<string, { income: number; expense: number }> = {}
  const expCatMap: Record<string, number> = {}
  const incCatMap: Record<string, number> = {}

  for (const t of list) {
    const mk = formatMonthKey(new Date(t.date))
    if (!monthlyMap[mk]) monthlyMap[mk] = { income: 0, expense: 0 }
    if (t.type === 'income') {
      totalIncome += t.amount
      monthlyMap[mk].income += t.amount
      if (t.status === 'pending') pendingIncome += t.amount
      incCatMap[t.category] = (incCatMap[t.category] || 0) + t.amount
    } else {
      totalExpense += t.amount
      monthlyMap[mk].expense += t.amount
      if (t.status === 'pending') pendingExpense += t.amount
      expCatMap[t.category] = (expCatMap[t.category] || 0) + t.amount
    }
  }

  const months = Object.keys(monthlyMap).sort()
  const monthlyData = months.map((m) => ({ month: m, ...monthlyMap[m] }))

  const expenseByCategory = Object.entries(expCatMap)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
  const incomeByCategory = Object.entries(incCatMap)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)

  return {
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    pendingIncome,
    pendingExpense,
    monthlyData,
    expenseByCategory,
    incomeByCategory,
  }
}

// ---- Mensalidades ----
async function buildMembership(r: MembershipRecord): Promise<Membership> {
  const pmap = await profileMap()
  let athlete: Athlete | undefined
  const a = await getOne<AthleteRecord>('athletes', r.athleteId)
  if (a) athlete = await buildAthlete(a, pmap)
  return {
    id: r.id,
    teamId: r.teamId,
    athleteId: r.athleteId,
    amount: r.amount,
    dueDay: r.dueDay,
    status: r.status,
    monthsPaid: r.monthsPaid,
    createdAt: r.createdAt,
    athlete,
  }
}

export async function opListMemberships(): Promise<Membership[]> {
  await ensureSeeded()
  const teamId = await getActiveTeamId()
  if (!teamId) return []
  const list = await getAllByIndex<MembershipRecord>('memberships', 'teamId', teamId)
  list.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt))
  return Promise.all(list.map(buildMembership))
}

export async function opCreateMembership(input: {
  athleteId: string
  amount: number
  dueDay: number
}): Promise<Membership> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const teamId = await getActiveTeamId()
  if (!teamId) throw new Error('Sem equipe ativa')
  const rec: MembershipRecord = {
    id: uuid(),
    teamId,
    athleteId: input.athleteId,
    amount: input.amount,
    dueDay: input.dueDay || 10,
    status: 'active',
    monthsPaid: [],
    createdAt: new Date().toISOString(),
  }
  await putOne('memberships', rec)
  return buildMembership(rec)
}

export async function opUpdateMembership(
  id: string,
  input: Partial<{ amount: number; dueDay: number; status: MembershipStatus }>
): Promise<Membership> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const r = await getOne<MembershipRecord>('memberships', id)
  if (!r) throw new Error('Mensalidade não encontrada.')
  const updated: MembershipRecord = {
    ...r,
    amount: input.amount !== undefined ? input.amount : r.amount,
    dueDay: input.dueDay !== undefined ? input.dueDay : r.dueDay,
    status: input.status !== undefined ? input.status : r.status,
  }
  await putOne('memberships', updated)
  return buildMembership(updated)
}

export async function opDeleteMembership(id: string): Promise<void> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  await deleteOne('memberships', id)
}

export async function opToggleMembershipPaid(
  id: string,
  monthKey: string,
  paid: boolean
): Promise<Membership> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const r = await getOne<MembershipRecord>('memberships', id)
  if (!r) throw new Error('Mensalidade não encontrada.')
  const set = new Set(r.monthsPaid)
  if (paid) set.add(monthKey)
  else set.delete(monthKey)
  const updated = { ...r, monthsPaid: Array.from(set).sort() }
  await putOne('memberships', updated)
  if (paid) {
    const athlete = await getOne<AthleteRecord>('athletes', r.athleteId)
    const txRec: FinanceTransactionRecord = {
      id: uuid(),
      teamId: r.teamId,
      type: 'income',
      category: 'Mensalidade',
      description: `Mensalidade ${monthKey}${athlete ? ` — ${athlete.id}` : ''}`,
      amount: r.amount,
      date: new Date().toISOString(),
      status: 'paid',
      athleteId: r.athleteId,
      supplierId: null,
      createdAt: new Date().toISOString(),
    }
    await putOne('financeTransactions', txRec)
  }
  return buildMembership(updated)
}

// ---- Fornecedores ----
export async function opListSuppliers(): Promise<Supplier[]> {
  await ensureSeeded()
  const teamId = await getActiveTeamId()
  if (!teamId) return []
  const list = await getAllByIndex<SupplierRecord>('suppliers', 'teamId', teamId)
  list.sort((a, b) => a.name.localeCompare(b.name))
  return list
}

export async function opCreateSupplier(input: {
  name: string
  category: string
  contact?: string | null
  phone?: string | null
  email?: string | null
  notes?: string | null
}): Promise<Supplier> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const teamId = await getActiveTeamId()
  if (!teamId) throw new Error('Sem equipe ativa')
  const rec: SupplierRecord = {
    id: uuid(),
    teamId,
    name: input.name,
    category: input.category || 'Outros',
    contact: input.contact ?? null,
    phone: input.phone ?? null,
    email: input.email ?? null,
    notes: input.notes ?? null,
    createdAt: new Date().toISOString(),
  }
  await putOne('suppliers', rec)
  return rec
}

export async function opUpdateSupplier(
  id: string,
  input: Partial<{
    name: string
    category: string
    contact: string | null
    phone: string | null
    email: string | null
    notes: string | null
  }>
): Promise<Supplier> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  const r = await getOne<SupplierRecord>('suppliers', id)
  if (!r) throw new Error('Fornecedor não encontrado.')
  const updated: SupplierRecord = {
    ...r,
    name: input.name !== undefined ? input.name : r.name,
    category: input.category !== undefined ? input.category : r.category,
    contact: input.contact !== undefined ? input.contact : r.contact,
    phone: input.phone !== undefined ? input.phone : r.phone,
    email: input.email !== undefined ? input.email : r.email,
    notes: input.notes !== undefined ? input.notes : r.notes,
  }
  await putOne('suppliers', updated)
  return updated
}

export async function opDeleteSupplier(id: string): Promise<void> {
  await ensureSeeded()
  const profile = await getCurrentProfile()
  if (!canManage(profile)) throw new Error('Sem permissão.')
  await deleteOne('suppliers', id)
}

// ---------------------------------------------------------------------------
// Helpers internos
// ---------------------------------------------------------------------------
async function notifyAthletes(
  teamId: string,
  title: string,
  message: string,
  type: NotificationType
): Promise<void> {
  const members = await getAllByIndex<TeamMemberRecord>('teamMembers', 'teamId', teamId)
  const now = new Date().toISOString()
  const notifs: AppNotification[] = members
    .filter((m) => m.role === 'athlete')
    .map((m) => ({ id: uuid(), profileId: m.profileId, title, message, type, read: false, createdAt: now }))
  await bulkPut('notifications', notifs)
}

/** Reseta todo o banco local (útil para demo/reset). */
export async function resetLocalDB(): Promise<void> {
  const db = await openDB()
  for (const s of STORES) {
    const tx = db.transaction(s, 'readwrite')
    await reqToPromise(tx.objectStore(s).clear())
    await txDone(tx)
  }
  seedingPromise = null
  if (typeof localStorage !== 'undefined') localStorage.removeItem(CURRENT_PROFILE_KEY)
}
