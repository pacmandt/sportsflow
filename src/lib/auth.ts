/**
 * Auth local (modo demo).
 *
 * Em produção, a autenticação é feita pelo Supabase Auth. No
 * ambiente de sandbox (sem Supabase configurado), usamos um
 * esquema simples de sessão via cookie httpOnly + Prisma, para
 * que toda a interface continue funcional.
 */
import { scryptSync, randomBytes, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'

const SESSION_COOKIE = 'sm_session'
const SESSION_DAYS = 7

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const hashBuf = Buffer.from(hash, 'hex')
  const testBuf = scryptSync(password, salt, 64)
  if (hashBuf.length !== testBuf.length) return false
  return timingSafeEqual(hashBuf, testBuf)
}

function createSessionToken(profileId: string): string {
  const raw = `${profileId}:${randomBytes(24).toString('hex')}`
  return Buffer.from(raw).toString('base64url')
}

function parseSessionToken(token: string): string | null {
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8')
    const [profileId] = decoded.split(':')
    return profileId || null
  } catch {
    return null
  }
}

export async function registerUser(input: {
  name: string
  email: string
  password: string
  role: 'admin' | 'coach' | 'athlete'
}) {
  const email = input.email.trim().toLowerCase()
  const existing = await db.profile.findUnique({ where: { email } })
  if (existing) throw new Error('E-mail já cadastrado')

  const profile = await db.profile.create({
    data: {
      name: input.name.trim(),
      email,
      role: input.role,
      password: hashPassword(input.password),
    },
  })

  return profile
}

export async function loginUser(email: string, password: string) {
  const profile = await db.profile.findUnique({
    where: { email: email.trim().toLowerCase() },
  })
  if (!profile || !profile.password) throw new Error('Credenciais inválidas')
  if (!verifyPassword(password, profile.password))
    throw new Error('Credenciais inválidas')

  return profile
}

export async function setSession(profileId: string) {
  const token = createSessionToken(profileId)
  const store = await cookies()
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * SESSION_DAYS,
  })
}

export async function clearSession() {
  const store = await cookies()
  store.delete(SESSION_COOKIE)
}

export async function getCurrentProfile() {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (!token) return null
  const profileId = parseSessionToken(token)
  if (!profileId) return null
  const profile = await db.profile.findUnique({ where: { id: profileId } })
  if (!profile) return null
  // nunca retorna a senha
  const { password: _pw, ...safe } = profile
  return safe
}

export async function requireAuth() {
  const profile = await getCurrentProfile()
  if (!profile) throw new Error('Não autenticado')
  return profile
}

/** Retorna os ids de equipes das quais o usuário é membro. */
export async function getUserTeamIds(profileId: string) {
  const members = await db.teamMember.findMany({
    where: { profileId },
    select: { teamId: true },
  })
  return members.map((m) => m.teamId)
}
