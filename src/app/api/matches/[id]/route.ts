import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext, canManage } from '@/lib/context'
import { serializeMatch } from '@/lib/serialize'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  const { id } = await params

  const match = await db.match.findUnique({
    where: { id },
    include: {
      team: true,
      statistics: { include: { athlete: { include: { profile: true } } } },
    },
  })
  if (!match) return NextResponse.json({ error: 'Jogo não encontrado.' }, { status: 404 })
  return NextResponse.json(serializeMatch(match))
}

export async function PUT(req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!canManage(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  const { id } = await params

  const body = await req.json()
  const {
    opponent, date, time, location, competition,
    status, teamScore, opponentScore,
  } = body as any

  const updated = await db.match.update({
    where: { id },
    data: {
      ...(opponent !== undefined ? { opponent } : {}),
      ...(date !== undefined ? { date: new Date(date) } : {}),
      ...(time !== undefined ? { time } : {}),
      ...(location !== undefined ? { location } : {}),
      ...(competition !== undefined ? { competition } : {}),
      ...(status !== undefined ? { status } : {}),
      ...(teamScore !== undefined ? { teamScore } : {}),
      ...(opponentScore !== undefined ? { opponentScore } : {}),
    },
    include: { team: true },
  })

  // Se finalizou o jogo, notifica atletas
  if (status === 'finished') {
    const athletes = await db.teamMember.findMany({
      where: { teamId: updated.teamId, role: 'athlete' },
      select: { profileId: true },
    })
    await db.notification.createMany({
      data: athletes.map((a) => ({
        profileId: a.profileId,
        title: 'Resultado registrado',
        message: `${updated.opponent} ${updated.teamScore} x ${updated.opponentScore}`,
        type: 'match',
      })),
    })
  }

  return NextResponse.json(serializeMatch(updated))
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!canManage(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  const { id } = await params
  await db.match.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
