import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext } from '@/lib/context'
import { serializeStatistic } from '@/lib/serialize'

type Params = { params: Promise<{ id: string }> }

/** GET /api/statistics/athlete/[id] — estatísticas de um atleta */
export async function GET(_req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  const { id } = await params

  const stats = await db.playerStatistic.findMany({
    where: { athleteId: id },
    include: { athlete: { include: { profile: true } }, match: true },
    orderBy: { createdAt: 'desc' },
  })

  const totals = {
    matches: stats.length,
    goals: stats.reduce((s, x) => s + x.goals, 0),
    assists: stats.reduce((s, x) => s + x.assists, 0),
    yellowCards: stats.reduce((s, x) => s + x.yellowCards, 0),
    redCards: stats.reduce((s, x) => s + x.redCards, 0),
    minutesPlayed: stats.reduce((s, x) => s + x.minutesPlayed, 0),
  }

  return NextResponse.json({
    totals,
    stats: stats.map(serializeStatistic),
  })
}
