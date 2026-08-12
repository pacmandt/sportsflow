import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext, canManage } from '@/lib/context'

type Params = { params: Promise<{ id: string }> }

/**
 * POST /api/trainings/[id]/attendance
 * Body: { attendance: [{ athleteId, status, notes? }] }
 */
export async function POST(req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!canManage(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  const { id } = await params

  const body = await req.json()
  const list = body.attendance as Array<{
    athleteId: string
    status: 'present' | 'absent' | 'justified'
    notes?: string
  }>
  if (!Array.isArray(list))
    return NextResponse.json({ error: 'Formato inválido.' }, { status: 400 })

  for (const item of list) {
    const existing = await db.trainingAttendance.findUnique({
      where: { trainingId_athleteId: { trainingId: id, athleteId: item.athleteId } },
    })
    if (existing) {
      await db.trainingAttendance.update({
        where: { id: existing.id },
        data: { status: item.status, notes: item.notes ?? null },
      })
    } else {
      await db.trainingAttendance.create({
        data: {
          trainingId: id,
          athleteId: item.athleteId,
          status: item.status,
          notes: item.notes ?? null,
        },
      })
    }
  }
  return NextResponse.json({ ok: true })
}
