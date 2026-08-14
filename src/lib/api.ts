/**
 * Helper de acesso a dados client-side.
 *
 * Em vez de fetch para API routes (Prisma/SQLite), roteia cada chamada
 * para a camada IndexedDB (@/lib/indexeddb). Assim o MVP roda 100% no
 * navegador e pode ser deployado como app estático na Vercel, sem
 * banco de dados no servidor.
 *
 * A assinatura é compatível com o uso anterior (`api<T>(url, init)`),
 * de forma que nenhuma view precisa ser alterada.
 */
import {
  opGetMe,
  opLogin,
  opGetDashboard,
  opListAthletes,
  opGetAthlete,
  opCreateAthlete,
  opUpdateAthlete,
  opDeleteAthlete,
  opListTrainings,
  opGetTraining,
  opCreateTraining,
  opUpdateTraining,
  opDeleteTraining,
  opSaveAttendance,
  opListMatches,
  opGetMatch,
  opCreateMatch,
  opUpdateMatch,
  opDeleteMatch,
  opSaveMatchStats,
  opGetMatchStats,
  opGetTeamStatistics,
  opGetAthleteStatistics,
  opListNotifications,
  opMarkNotification,
  opDeleteNotification,
  opMarkAllNotificationsRead,
  opGetProfile,
  opUpdateProfile,
  opListTeams,
  opCreateTeam,
  opListUsers,
  opUpdateUserRole,
  opListFinanceTransactions,
  opCreateFinanceTransaction,
  opUpdateFinanceTransaction,
  opDeleteFinanceTransaction,
  opGetFinanceSummary,
  opListMemberships,
  opCreateMembership,
  opUpdateMembership,
  opDeleteMembership,
  opToggleMembershipPaid,
  opListSuppliers,
  opCreateSupplier,
  opUpdateSupplier,
  opDeleteSupplier,
} from '@/lib/indexeddb'

export async function api<T>(
  url: string,
  init?: RequestInit
): Promise<T> {
  const method = (init?.method || 'GET').toUpperCase()
  const u = new URL(url, 'http://local')
  const path = u.pathname
  const q = u.searchParams
  let body: any = undefined
  if (init?.body) {
    try {
      body = JSON.parse(init.body as string)
    } catch {
      body = init.body
    }
  }

  const result = await route(path, method, q, body)
  // endpoints sem corpo de resposta significativo
  if (result === undefined) return undefined as T
  return result as T
}

async function route(
  path: string,
  method: string,
  q: URLSearchParams,
  body: any
): Promise<unknown> {
  const seg = path.replace(/^\/api\/?/, '').split('/').filter(Boolean)
  const [a, b, c] = seg

  // ---- Auth ----
  if (a === 'auth') {
    if (b === 'me' && method === 'GET') return opGetMe()
    if (b === 'login' && method === 'POST') return opLogin()
    if (b === 'register' && method === 'POST') return opLogin()
    if (b === 'logout' && method === 'POST') return { ok: true }
  }

  // ---- Dashboard ----
  if (a === 'dashboard' && method === 'GET') return opGetDashboard()

  // ---- Athletes ----
  if (a === 'athletes') {
    if (!b) {
      if (method === 'GET') return opListAthletes(q.get('search') || '', q.get('position') || '')
      if (method === 'POST') return opCreateAthlete(body)
    } else {
      if (!c) {
        if (method === 'GET') return opGetAthlete(b)
        if (method === 'PUT') return opUpdateAthlete(b, body)
        if (method === 'DELETE') return opDeleteAthlete(b)
      }
    }
  }

  // ---- Trainings ----
  if (a === 'trainings') {
    if (!b) {
      if (method === 'GET') return opListTrainings(q.get('month') || undefined)
      if (method === 'POST') return opCreateTraining(body)
    } else {
      if (!c) {
        if (method === 'GET') return opGetTraining(b)
        if (method === 'PUT') return opUpdateTraining(b, body)
        if (method === 'DELETE') return opDeleteTraining(b)
      }
      if (c === 'attendance' && method === 'POST') return opSaveAttendance(b, body?.attendance || [])
    }
  }

  // ---- Matches ----
  if (a === 'matches') {
    if (!b) {
      if (method === 'GET') return opListMatches(q.get('status') || undefined)
      if (method === 'POST') return opCreateMatch(body)
    } else {
      if (!c) {
        if (method === 'GET') return opGetMatch(b)
        if (method === 'PUT') return opUpdateMatch(b, body)
        if (method === 'DELETE') return opDeleteMatch(b)
      }
      if (c === 'statistics') {
        if (method === 'POST') return opSaveMatchStats(b, body?.statistics || [])
        if (method === 'GET') return opGetMatchStats(b)
      }
    }
  }

  // ---- Statistics ----
  if (a === 'statistics') {
    if (!b && method === 'GET') return opGetTeamStatistics()
    if (b === 'athlete' && c && method === 'GET') return opGetAthleteStatistics(c)
  }

  // ---- Notifications ----
  if (a === 'notifications') {
    if (!b) {
      if (method === 'GET') return opListNotifications()
    } else if (b === 'read-all') {
      if (method === 'POST') return opMarkAllNotificationsRead()
    } else {
      if (method === 'PUT') return opMarkNotification(b, body?.read ?? true)
      if (method === 'DELETE') return opDeleteNotification(b)
    }
  }

  // ---- Profile ----
  if (a === 'profile') {
    if (method === 'GET') return opGetProfile()
    if (method === 'PUT') return opUpdateProfile(body)
  }

  // ---- Teams ----
  if (a === 'teams') {
    if (method === 'GET') return opListTeams()
    if (method === 'POST') return opCreateTeam(body)
  }

  // ---- Users ----
  if (a === 'users') {
    if (method === 'GET') return opListUsers()
    if (method === 'PUT') return opUpdateUserRole(body?.profileId, body?.role)
  }

  // ---- Finance: Summary ----
  if (a === 'finance' && !b && method === 'GET') return opGetFinanceSummary()

  // ---- Finance: Transactions ----
  if (a === 'finance' && b === 'transactions') {
    if (!c) {
      if (method === 'GET') return opListFinanceTransactions(q.get('type') || undefined)
      if (method === 'POST') return opCreateFinanceTransaction(body)
    } else {
      if (method === 'PUT') return opUpdateFinanceTransaction(c, body)
      if (method === 'DELETE') return opDeleteFinanceTransaction(c)
    }
  }

  // ---- Finance: Memberships ----
  if (a === 'finance' && b === 'memberships') {
    if (!c && method === 'GET') return opListMemberships()
    if (!c && method === 'POST') return opCreateMembership(body)
    if (c && method === 'PUT') return opUpdateMembership(c, body)
    if (c && method === 'DELETE') return opDeleteMembership(c)
    if (c && method === 'PATCH') return opToggleMembershipPaid(c, body?.monthKey, !!body?.paid)
  }

  // ---- Finance: Suppliers ----
  if (a === 'finance' && b === 'suppliers') {
    if (!c && method === 'GET') return opListSuppliers()
    if (!c && method === 'POST') return opCreateSupplier(body)
    if (c && method === 'PUT') return opUpdateSupplier(c, body)
    if (c && method === 'DELETE') return opDeleteSupplier(c)
  }

  throw new Error(`Endpoint não mapeado: ${method} ${path}`)
}
