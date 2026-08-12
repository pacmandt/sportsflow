import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext, canManage } from '@/lib/context'
import { serializeTraining } from '@/lib/serialize'

export async function GET(req: NextRequest) {
  const { profile, activeTeamId } = await getContext()
  if (!profile || !activeTeamId)
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const month = searchParams.get('month') // ex.: 2025-01

  let where: any = { teamId: activeTeamId }
  if (month) {
    const [y, m] = month.split('-').map(Number)
    const start = new Date(y, m - 1, 1)
    const end = new Date(y, m, 1)
    where = { ...where, date: { gte: start, lt: end } }
  }

  const trainings = await db.training.findMany({
    where,
    include: { team: true, attendance: { include: { athlete: { include: { profile: true } } } } },
    orderBy: { date: 'asc' },
  })
  return NextResponse.json(trainings.map(serializeTraining))
}

export async function POST(req: NextRequest) {
  const { profile, activeTeamId } = await getContext()
  if (!profile || !activeTeamId)
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!canManage(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })

  const body = await req.json()
  const { title, description, date, startTime, endTime, location } = body as {
    title?: string
    description?: string
    date?: string
    startTime?: string
    endTime?: string
    location?: string
  }
  if (!title || !date || !startTime || !endTime)
    return NextResponse.json({ error: 'Campos obrigatórios faltando.' }, { status: 400 })

  const training = await db.training.create({
    data: {
      teamId: activeTeamId,
      title,
      description,
      date: new Date(date),
      startTime,
      endTime,
      location,
      createdBy: profile.id,
    },
    include: { team: true },
  })

  // notifica atletas da equipe
  const athletes = await db.teamMember.findMany({
    where: { teamId: activeTeamId, role: 'athlete' },
    select: { profileId: true },
  })
  await db.notification.createMany({
    data: athletes.map((a) => ({
      profileId: a.profileId,
      title: 'Novo treino',
      message: `${title} — ${new Date(date).toLocaleDateString('pt-BR')} às ${startTime}`,
      type: 'training',
    })),
  })

  return NextResponse.json(serializeTraining(training))
}
