/**
 * Helpers de permissão / contexto por equipe.
 * Espelham a lógica RLS do Supabase no lado servidor (modo demo).
 */
import { db } from '@/lib/db'
import { getCurrentProfile } from '@/lib/auth'

export async function getContext() {
  const profile = await getCurrentProfile()
  if (!profile) return { profile: null, teamIds: [] as string[], activeTeamId: null }

  const members = await db.teamMember.findMany({
    where: { profileId: profile.id },
    include: { team: true },
    orderBy: { createdAt: 'asc' },
  })
  const teamIds = members.map((m) => m.teamId)
  const activeTeamId = teamIds[0] ?? null
  const activeTeam = members[0]?.team ?? null

  return { profile, teamIds, activeTeamId, activeTeam }
}

export function canManage(profile: { role: string } | null) {
  return profile?.role === 'admin' || profile?.role === 'coach'
}

export function isAdmin(profile: { role: string } | null) {
  return profile?.role === 'admin'
}
