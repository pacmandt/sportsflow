import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext } from '@/lib/context'

/**
 * GET /api/statistics
 * Retorna estatísticas agregadas da equipe ativa:
 *  - ranking de atletas (gols, assistências, cartões, minutos)
 *  - desempenho da equipe (jogos, vitórias, empates, derrotas)
 *  - evolução de gols por jogo
 */
export async function GET() {
  const { profile, activeTeamId } = await getContext()
  if (!profile || !activeTeamId)
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const athletes = await db.athlete.findMany({
    where: { teamId: activeTeamId },
    include: { profile: true },
  })

  const stats = await db.playerStatistic.findMany({
    where: { athlete: { teamId: activeTeamId } },
    include: { athlete: { include: { profile: true } }, match: true },
  })

  // ranking por atleta
  const ranking = athletes.map((a) => {
    const athleteStats = stats.filter((s) => s.athleteId === a.id)
    return {
      athleteId: a.id,
      name: a.profile.name,
      position: a.position,
      jerseyNumber: a.jerseyNumber,
      matches: athleteStats.length,
      goals: athleteStats.reduce((sum, s) => sum + s.goals, 0),
      assists: athleteStats.reduce((sum, s) => sum + s.assists, 0),
      yellowCards: athleteStats.reduce((sum, s) => sum + s.yellowCards, 0),
      redCards: athleteStats.reduce((sum, s) => sum + s.redCards, 0),
      minutesPlayed: athleteStats.reduce((sum, s) => sum + s.minutesPlayed, 0),
    }
  })
  ranking.sort((x, y) => y.goals - x.goals || y.assists - x.assists)

  // desempenho da equipe
  const matches = await db.match.findMany({
    where: { teamId: activeTeamId, status: 'finished' },
    orderBy: { date: 'asc' },
  })
  const wins = matches.filter((m) => m.teamScore > m.opponentScore).length
  const draws = matches.filter((m) => m.teamScore === m.opponentScore).length
  const losses = matches.filter((m) => m.teamScore < m.opponentScore).length

  // evolução de gols por jogo
  const goalsEvolution = matches.map((m) => ({
    label: `${m.opponent} (${new Date(m.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })})`,
    goals: m.teamScore,
    conceded: m.opponentScore,
  }))

  return NextResponse.json({
    ranking,
    teamPerformance: {
      played: matches.length,
      wins,
      draws,
      losses,
      goalsFor: matches.reduce((s, m) => s + m.teamScore, 0),
      goalsAgainst: matches.reduce((s, m) => s + m.opponentScore, 0),
    },
    goalsEvolution,
  })
}
