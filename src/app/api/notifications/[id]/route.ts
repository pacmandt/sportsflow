import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext } from '@/lib/context'

type Params = { params: Promise<{ id: string }> }

/** PUT /api/notifications/[id] — marcar como lida { read: boolean } */
export async function PUT(req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  const { id } = await params

  const body = await req.json().catch(() => ({}))
  const read = body.read !== undefined ? !!body.read : true

  await db.notification.updateMany({
    where: { id, profileId: profile.id },
    data: { read },
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  const { id } = await params
  await db.notification.deleteMany({ where: { id, profileId: profile.id } })
  return NextResponse.json({ ok: true })
}
