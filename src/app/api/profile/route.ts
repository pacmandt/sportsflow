import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentProfile } from '@/lib/auth'
import { serializeProfile } from '@/lib/serialize'

/** GET /api/profile — perfil do usuário logado */
export async function GET() {
  const profile = await getCurrentProfile()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  return NextResponse.json(serializeProfile(profile))
}

/** PUT /api/profile — atualiza nome e avatar */
export async function PUT(req: NextRequest) {
  const profile = await getCurrentProfile()
  if (!profile) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const body = await req.json()
  const { name, avatarUrl } = body as { name?: string; avatarUrl?: string }

  const updated = await db.profile.update({
    where: { id: profile.id },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(avatarUrl !== undefined ? { avatarUrl } : {}),
    },
  })
  return NextResponse.json(serializeProfile(updated))
}
