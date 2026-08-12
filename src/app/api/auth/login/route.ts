import { NextRequest, NextResponse } from 'next/server'
import { loginUser, setSession } from '@/lib/auth'
import { serializeProfile } from '@/lib/serialize'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()
    if (!email || !password)
      return NextResponse.json({ error: 'Informe e-mail e senha.' }, { status: 400 })

    const profile = await loginUser(email, password)
    await setSession(profile.id)

    const member = await db.teamMember.findFirst({
      where: { profileId: profile.id },
      include: { team: true },
      orderBy: { createdAt: 'asc' },
    })

    return NextResponse.json({
      profile: serializeProfile(profile),
      activeTeam: member?.team
        ? {
            id: member.team.id,
            name: member.team.name,
            sport: member.team.sport,
          }
        : null,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Erro no login.' }, { status: 400 })
  }
}
