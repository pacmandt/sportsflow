/**
 * Serializers — convertem objetos Prisma para os tipos da API.
 * (Prisma devolve Date; a API trabalha com ISO strings.)
 */
import type {
  Athlete,
  Match,
  PlayerStatistic,
  Profile,
  Team,
  Training,
  TrainingAttendance,
  AppNotification,
} from '@/types'

type ProfileRow = {
  id: string
  email: string
  name: string
  role: string
  avatarUrl: string | null
  createdAt: Date
  password?: string | null
}

export function serializeProfile(p: ProfileRow): Profile {
  return {
    id: p.id,
    email: p.email,
    name: p.name,
    role: p.role as Profile['role'],
    avatarUrl: p.avatarUrl,
    createdAt: p.createdAt.toISOString(),
  }
}

type TeamRow = {
  id: string
  name: string
  sport: string
  logoUrl: string | null
  description: string | null
  ownerId: string | null
  createdAt: Date
}

export function serializeTeam(t: TeamRow): Team {
  return {
    id: t.id,
    name: t.name,
    sport: t.sport,
    logoUrl: t.logoUrl,
    description: t.description,
    ownerId: t.ownerId,
    createdAt: t.createdAt.toISOString(),
  }
}

type AthleteRow = {
  id: string
  profileId: string
  teamId: string
  position: string | null
  jerseyNumber: number | null
  birthDate: Date | null
  height: number | null
  weight: number | null
  createdAt: Date
  profile?: ProfileRow | null
  team?: TeamRow | null
}

export function serializeAthlete(a: AthleteRow): Athlete {
  return {
    id: a.id,
    profileId: a.profileId,
    teamId: a.teamId,
    position: a.position,
    jerseyNumber: a.jerseyNumber,
    birthDate: a.birthDate ? a.birthDate.toISOString() : null,
    height: a.height,
    weight: a.weight,
    createdAt: a.createdAt.toISOString(),
    profile: a.profile ? serializeProfile(a.profile) : undefined,
    team: a.team ? serializeTeam(a.team) : undefined,
  }
}

type TrainingRow = {
  id: string
  teamId: string
  title: string
  description: string | null
  date: Date
  startTime: string
  endTime: string
  location: string | null
  createdBy: string | null
  createdAt: Date
  team?: TeamRow | null
  attendance?: Array<{
    id: string
    trainingId: string
    athleteId: string
    status: string
    notes: string | null
    createdAt: Date
    athlete?: AthleteRow | null
  }>
}

export function serializeTraining(t: TrainingRow): Training {
  return {
    id: t.id,
    teamId: t.teamId,
    title: t.title,
    description: t.description,
    date: t.date.toISOString(),
    startTime: t.startTime,
    endTime: t.endTime,
    location: t.location,
    createdBy: t.createdBy,
    createdAt: t.createdAt.toISOString(),
    team: t.team ? serializeTeam(t.team) : undefined,
    attendance: t.attendance
      ? t.attendance.map((a) => ({
          id: a.id,
          trainingId: a.trainingId,
          athleteId: a.athleteId,
          status: a.status as TrainingAttendance['status'],
          notes: a.notes,
          createdAt: a.createdAt.toISOString(),
          athlete: a.athlete ? serializeAthlete(a.athlete) : undefined,
        }))
      : undefined,
  }
}

type MatchRow = {
  id: string
  teamId: string
  opponent: string
  date: Date
  time: string
  location: string | null
  competition: string | null
  status: string
  teamScore: number
  opponentScore: number
  createdBy: string | null
  createdAt: Date
  team?: TeamRow | null
  statistics?: Array<{
    id: string
    matchId: string
    athleteId: string
    minutesPlayed: number
    goals: number
    assists: number
    yellowCards: number
    redCards: number
    createdAt: Date
    athlete?: AthleteRow | null
  }>
}

export function serializeMatch(m: MatchRow): Match {
  return {
    id: m.id,
    teamId: m.teamId,
    opponent: m.opponent,
    date: m.date.toISOString(),
    time: m.time,
    location: m.location,
    competition: m.competition,
    status: m.status as Match['status'],
    teamScore: m.teamScore,
    opponentScore: m.opponentScore,
    createdBy: m.createdBy,
    createdAt: m.createdAt.toISOString(),
    team: m.team ? serializeTeam(m.team) : undefined,
    statistics: m.statistics
      ? m.statistics.map((s) => ({
          id: s.id,
          matchId: s.matchId,
          athleteId: s.athleteId,
          minutesPlayed: s.minutesPlayed,
          goals: s.goals,
          assists: s.assists,
          yellowCards: s.yellowCards,
          redCards: s.redCards,
          createdAt: s.createdAt.toISOString(),
          athlete: s.athlete ? serializeAthlete(s.athlete) : undefined,
        }))
      : undefined,
  }
}

type StatRow = {
  id: string
  matchId: string
  athleteId: string
  minutesPlayed: number
  goals: number
  assists: number
  yellowCards: number
  redCards: number
  createdAt: Date
  athlete?: AthleteRow | null
  match?: MatchRow | null
}

export function serializeStatistic(s: StatRow): PlayerStatistic {
  return {
    id: s.id,
    matchId: s.matchId,
    athleteId: s.athleteId,
    minutesPlayed: s.minutesPlayed,
    goals: s.goals,
    assists: s.assists,
    yellowCards: s.yellowCards,
    redCards: s.redCards,
    createdAt: s.createdAt.toISOString(),
    athlete: s.athlete ? serializeAthlete(s.athlete) : undefined,
    match: s.match ? serializeMatch(s.match) : undefined,
  }
}

type NotifRow = {
  id: string
  profileId: string
  title: string
  message: string
  type: string
  read: boolean
  createdAt: Date
}

export function serializeNotification(n: NotifRow): AppNotification {
  return {
    id: n.id,
    profileId: n.profileId,
    title: n.title,
    message: n.message,
    type: n.type as AppNotification['type'],
    read: n.read,
    createdAt: n.createdAt.toISOString(),
  }
}
