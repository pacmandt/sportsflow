import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getContext, canManage } from '@/lib/context'
import { serializeAthlete } from '@/lib/serialize'

export async function GET(req: NextRequest) {
  const { profile, activeTeamId } = await getContext()
  if (!profile || !activeTeamId)
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const position = searchParams.get('position') || ''

  const athletes = await db.athlete.findMany({
    where: {
      teamId: activeTeamId,
      ...(search
        ? { profile: { name: { contains: search } } }
        : {}),
      ...(position ? { position } : {}),
    },
    include: { profile: true, team: true },
    orderBy: { jerseyNumber: 'asc' },
  })
  return NextResponse.json(athletes.map(serializeAthlete))
}

export async function POST(req: NextRequest) {
  const { profile, activeTeamId } = await getContext()
  if (!profile || !activeTeamId)
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  if (!canManage(profile))
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })

  const body = await req.json()
  const { name, email, position, jerseyNumber, birthDate, height, weight } = body as {
    name?: string
    email?: string
    position?: string
    jerseyNumber?: number
    birthDate?: string
    height?: number
    weight?: number
  }
  if (!name || !email)
    return NextResponse.json({ error: 'Nome e e-mail obrigatórios.' }, { status: 400 })

  // Cria um profile de atleta (senha padrão 123456)
  const { scryptSync, randomBytes } = await import('crypto')
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync('123456', salt, 64).toString('hex')

  const newProfile = await db.profile.create({
    data: {
      name,
      email: email.trim().toLowerCase(),
      role: 'athlete',
      password: `${salt}:${hash}`,
    },
  })
  await db.teamMember.create({
    data: { teamId: activeTeamId, profileId: newProfile.id, role: 'athlete' },
  })
  const athlete = await db.athlete.create({
    data: {
      profileId: newProfile.id,
      teamId: activeTeamId,
      position: position || null,
      jerseyNumber: jerseyNumber ?? null,
      birthDate: birthDate ? new Date(birthDate) : null,
      height: height ?? null,
      weight: weight ?? null,
    },
    include: { profile: true, team: true },
  })
  return NextResponse.json(serializeAthlete(athlete))
}
