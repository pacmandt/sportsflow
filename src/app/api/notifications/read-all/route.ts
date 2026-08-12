import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext } from '@/lib/context'

/** POST /api/notifications/read-all — marca todas como lidas */
export async function POST() {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  await db.notification.updateMany({
    where: { profileId: profile.id, read: false },
    data: { read: true },
  })
  return NextResponse.json({ ok: true })
}
