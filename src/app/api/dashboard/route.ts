import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext } from '@/lib/context'
import { serializeMatch, serializeTraining } from '@/lib/serialize'
import type { DashboardData } from '@/types'

export async function GET() {
  const { profile, activeTeamId } = await getContext()
  if (!profile || !activeTeamId)
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const now = new Date()

  const [athletesCount, upcomingMatches, upcomingTrainings, finishedMatches] =
    await Promise.all([
      db.athlete.count({ where: { teamId: activeTeamId } }),
      db.match.findMany({
        where: { teamId: activeTeamId, date: { gte: now }, status: 'scheduled' },
        orderBy: { date: 'asc' },
        take: 5,
      }),
      db.training.findMany({
        where: { teamId: activeTeamId, date: { gte: now } },
        orderBy: { date: 'asc' },
        take: 5,
      }),
      db.match.findMany({
        where: { teamId: activeTeamId, status: 'finished' },
        orderBy: { date: 'desc' },
        take: 6,
      }),
    ])

  const wins = finishedMatches.filter((m) => m.teamScore > m.opponentScore).length
  const draws = finishedMatches.filter((m) => m.teamScore === m.opponentScore).length
  const losses = finishedMatches.filter((m) => m.teamScore < m.opponentScore).length

  const data: DashboardData = {
    nextMatch: upcomingMatches[0] ? serializeMatch(upcomingMatches[0]) : undefined,
    nextTraining: upcomingTrainings[0]
      ? serializeTraining(upcomingTrainings[0])
      : undefined,
    athletesCount,
    matchesPlayed: finishedMatches.length,
    wins,
    draws,
    losses,
    recentResults: finishedMatches.map((m) => ({
      id: m.id,
      opponent: m.opponent,
      teamScore: m.teamScore,
      opponentScore: m.opponentScore,
      status: m.status,
      date: m.date.toISOString(),
    })),
    upcomingMatches: upcomingMatches.map(serializeMatch),
    upcomingTrainings: upcomingTrainings.map(serializeTraining),
  }

  return NextResponse.json(data)
}
