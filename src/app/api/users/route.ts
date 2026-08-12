import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext, isAdmin } from '@/lib/context'
import { serializeProfile } from '@/lib/serialize'

/** GET /api/users — lista membros da equipe ativa (admin) */
export async function GET() {
  const { profile, activeTeamId } = await getContext()
  if (!profile || !activeTeamId)
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!isAdmin(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })

  const members = await db.teamMember.findMany({
    where: { teamId: activeTeamId },
    include: { profile: true },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json(
    members.map((m) => ({
      ...serializeProfile(m.profile),
      memberRole: m.role,
      joinedAt: m.createdAt.toISOString(),
    }))
  )
}

/** PUT /api/users — atualiza role de um membro { profileId, role } */
export async function PUT(req: NextRequest) {
  const { profile, activeTeamId } = await getContext()
  if (!profile || !activeTeamId)
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!isAdmin(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })

  const body = await req.json()
  const { profileId, role } = body as { profileId: string; role: string }
  if (!['admin', 'coach', 'athlete'].includes(role))
    return NextResponse.json({ error: 'Role inválido.' }, { status: 400 })

  await db.teamMember.updateMany({
    where: { teamId: activeTeamId, profileId },
    data: { role },
  })
  return NextResponse.json({ ok: true })
}
