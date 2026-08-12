import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext, canManage } from '@/lib/context'
import { serializeTeam } from '@/lib/serialize'

export async function GET() {
  const { profile, teamIds } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const teams = await db.team.findMany({
    where: { id: { in: teamIds } },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json(teams.map(serializeTeam))
}

export async function POST(req: Request) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!canManage(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })

  const body = await req.json()
  const { name, sport, description } = body as {
    name?: string
    sport?: string
    description?: string
  }
  if (!name) return NextResponse.json({ error: 'Nome obrigatório.' }, { status: 400 })

  const team = await db.team.create({
    data: {
      name,
      sport: sport || 'Futebol',
      description,
      ownerId: profile.id,
    },
  })
  // criador vira admin da equipe
  await db.teamMember.create({
    data: { teamId: team.id, profileId: profile.id, role: 'admin' },
  })
  return NextResponse.json(serializeTeam(team))
}
