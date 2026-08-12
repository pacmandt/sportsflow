import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext, canManage } from '@/lib/context'
import { serializeStatistic } from '@/lib/serialize'

type Params = { params: Promise<{ id: string }> }

/**
 * POST /api/matches/[id]/statistics
 * Body: { statistics: [{ athleteId, minutesPlayed, goals, assists, yellowCards, redCards }] }
 */
export async function POST(req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!canManage(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  const { id } = await params

  const body = await req.json()
  const list = body.statistics as Array<{
    athleteId: string
    minutesPlayed: number
    goals: number
    assists: number
    yellowCards: number
    redCards: number
  }>
  if (!Array.isArray(list))
    return NextResponse.json({ error: 'Formato inválido.' }, { status: 400 })

  for (const item of list) {
    const existing = await db.playerStatistic.findUnique({
      where: { matchId_athleteId: { matchId: id, athleteId: item.athleteId } },
    })
    if (existing) {
      await db.playerStatistic.update({
        where: { id: existing.id },
        data: {
          minutesPlayed: item.minutesPlayed,
          goals: item.goals,
          assists: item.assists,
          yellowCards: item.yellowCards,
          redCards: item.redCards,
        },
      })
    } else {
      await db.playerStatistic.create({
        data: {
          matchId: id,
          athleteId: item.athleteId,
          minutesPlayed: item.minutesPlayed,
          goals: item.goals,
          assists: item.assists,
          yellowCards: item.yellowCards,
          redCards: item.redCards,
        },
      })
    }
  }
  return NextResponse.json({ ok: true })
}

/** GET retorna as estatísticas da partida */
export async function GET(_req: NextRequest, { params }: Params) {
  const { profile } = await getContext()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  const { id } = await params

  const stats = await db.playerStatistic.findMany({
    where: { matchId: id },
    include: { athlete: { include: { profile: true } }, match: true },
  })
  return NextResponse.json(stats.map(serializeStatistic))
}
