import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext, canManage } from '@/lib/context'
import { serializeMatch } from '@/lib/serialize'

export async function GET(req: NextRequest) {
  const { profile, activeTeamId } = await getContext()
  if (!profile || !activeTeamId)
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')

  const matches = await db.match.findMany({
    where: {
      teamId: activeTeamId,
      ...(status ? { status } : {}),
    },
    include: { team: true, statistics: { include: { athlete: { include: { profile: true } } } } },
    orderBy: { date: 'desc' },
  })
  return NextResponse.json(matches.map(serializeMatch))
}

export async function POST(req: NextRequest) {
  const { profile, activeTeamId } = await getContext()
  if (!profile || !activeTeamId)
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!canManage(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })

  const body = await req.json()
  const { opponent, date, time, location, competition } = body as {
    opponent?: string
    date?: string
    time?: string
    location?: string
    competition?: string
  }
  if (!opponent || !date || !time)
    return NextResponse.json({ error: 'Campos obrigatórios faltando.' }, { status: 400 })

  const match = await db.match.create({
    data: {
      teamId: activeTeamId,
      opponent,
      date: new Date(date),
      time,
      location,
      competition,
      status: 'scheduled',
      createdBy: profile.id,
    },
    include: { team: true },
  })

  const athletes = await db.teamMember.findMany({
    where: { teamId: activeTeamId, role: 'athlete' },
    select: { profileId: true },
  })
  await db.notification.createMany({
    data: athletes.map((a) => ({
      profileId: a.profileId,
      title: 'Novo jogo agendado',
      message: `${opponent} — ${new Date(date).toLocaleDateString('pt-BR')} às ${time}`,
      type: 'match',
    })),
  })

  return NextResponse.json(serializeMatch(match))
}
