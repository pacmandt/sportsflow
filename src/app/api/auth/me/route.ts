import { NextResponse } from 'next/server'
import { getCurrentProfile } from '@/lib/auth'
import { serializeProfile, serializeTeam } from '@/lib/serialize'
import { db } from '@/lib/db'

export async function GET() {
  const profile = await getCurrentProfile()
  if (!profile) return NextResponse.json({ profile: null, activeTeam: null })

  const member = await db.teamMember.findFirst({
    where: { profileId: profile.id },
    include: { team: true },
    orderBy: { createdAt: 'asc' },
  })

  return NextResponse.json({
    profile: serializeProfile(profile),
    activeTeam: member?.team ? serializeTeam(member.team) : null,
  })
}
