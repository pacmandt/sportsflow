import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext, canManage } from '@/lib/context'
import { serializeAthlete, serializeStatistic } from '@/lib/serialize'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  const { id } = await params

  const athlete = await db.athlete.findUnique({
    where: { id },
    include: {
      profile: true,
      team: true,
      statistics: { include: { athlete: true, match: true }, orderBy: { createdAt: 'desc' } },
    },
  })
  if (!athlete) return NextResponse.json({ error: 'Atleta não encontrado.' }, { status: 404 })

  return NextResponse.json({
    ...serializeAthlete(athlete),
    statistics: athlete.statistics.map(serializeStatistic),
  })
}

export async function PUT(req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!canManage(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  const { id } = await params

  const body = await req.json()
  const { name, position, jerseyNumber, birthDate, height, weight } = body as {
    name?: string
    position?: string
    jerseyNumber?: number
    birthDate?: string
    height?: number
    weight?: number
  }

  const athlete = await db.athlete.findUnique({ where: { id } })
  if (!athlete) return NextResponse.json({ error: 'Atleta não encontrado.' }, { status: 404 })

  if (name) {
    await db.profile.update({ where: { id: athlete.profileId }, data: { name } })
  }
  const updated = await db.athlete.update({
    where: { id },
    data: {
      position: position ?? null,
      jerseyNumber: jerseyNumber ?? null,
      birthDate: birthDate ? new Date(birthDate) : null,
      height: height ?? null,
      weight: weight ?? null,
    },
    include: { profile: true, team: true },
  })
  return NextResponse.json(serializeAthlete(updated))
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!canManage(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  const { id } = await params

  const athlete = await db.athlete.findUnique({ where: { id } })
  if (!athlete) return NextResponse.json({ error: 'Atleta não encontrado.' }, { status: 404 })

  // remove atleta + vínculo na equipe + profile
  await db.athlete.delete({ where: { id } })
  await db.teamMember.deleteMany({
    where: { profileId: athlete.profileId },
  })
  await db.profile.delete({ where: { id: athlete.profileId } })
  return NextResponse.json({ ok: true })
}
