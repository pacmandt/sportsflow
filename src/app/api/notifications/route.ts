import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext } from '@/lib/context'
import { serializeNotification } from '@/lib/serialize'

export async function GET() {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const notifs = await db.notification.findMany({
    where: { profileId: profile.id },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(notifs.map(serializeNotification))
}
