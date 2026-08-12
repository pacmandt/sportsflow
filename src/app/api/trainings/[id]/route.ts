import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext, canManage } from '@/lib/context'
import { serializeTraining } from '@/lib/serialize'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  const { id } = await params

  const training = await db.training.findUnique({
    where: { id },
    include: {
      team: true,
      attendance: { include: { athlete: { include: { profile: true } } } },
    },
  })
  if (!training) return NextResponse.json({ error: 'Treino não encontrado.' }, { status: 404 })
  return NextResponse.json(serializeTraining(training))
}

export async function PUT(req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!canManage(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  const { id } = await params

  const body = await req.json()
  const { title, description, date, startTime, endTime, location } = body as any
  const updated = await db.training.update({
    where: { id },
    data: {
      ...(title !== undefined ? { title } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(date !== undefined ? { date: new Date(date) } : {}),
      ...(startTime !== undefined ? { startTime } : {}),
      ...(endTime !== undefined ? { endTime } : {}),
      ...(location !== undefined ? { location } : {}),
    },
    include: { team: true },
  })
  return NextResponse.json(serializeTraining(updated))
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!canManage(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  const { id } = await params
  await db.training.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
