import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { registerUser, setSession } from '@/lib/auth'
import { serializeProfile } from '@/lib/serialize'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, email, password, role } = body as {
      name?: string
      email?: string
      password?: string
      role?: string
    }
    if (!name || !email || !password)
      return NextResponse.json({ error: 'Preencha todos os campos.' }, { status: 400 })
    if (password.length < 6)
      return NextResponse.json({ error: 'A senha deve ter ao menos 6 caracteres.' }, { status: 400 })

    const validRoles = ['admin', 'coach', 'athlete'] as const
    const finalRole = validRoles.includes(role as any)
      ? (role as (typeof validRoles)[number])
      : 'athlete'

    const profile = await registerUser({ name, email, password, role: finalRole })
    await setSession(profile.id)
    return NextResponse.json(serializeProfile(profile))
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Erro no cadastro.' }, { status: 400 })
  }
}
