/**
 * Cliente Supabase (browser).
 *
 * Em produção, defina NEXT_PUBLIC_SUPABASE_URL e
 * NEXT_PUBLIC_SUPABASE_ANON_KEY. Quando ausentes, a aplicação
 * opera em "modo demo" usando o banco local (Prisma/SQLite),
 * mantendo a interface totalmente funcional.
 */
import { createClient as sbCreateClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

/** Indica se o Supabase está configurado no ambiente. */
export const isSupabaseConfigured =
  supabaseUrl.length > 0 && supabaseAnonKey.length > 0 && !supabaseUrl.includes('YOUR-PROJECT')

let client: SupabaseClient | null = null

/**
 * Cliente Supabase para uso no browser.
 * Retorna null quando o Supabase não está configurado (modo demo).
 */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null
  if (!client) {
    client = sbCreateClient(supabaseUrl, supabaseAnonKey)
  }
  return client
}

export const supabase = getSupabase()
