/**
 * Cliente Supabase (browser).
 *
 * Em produção, defina NEXT_PUBLIC_SUPABASE_URL e
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (chave publicável no formato
 * sb_publishable_***). Quando ausentes, a aplicação opera em "modo
 * demo" usando o banco local (Prisma/SQLite), mantendo a interface
 * totalmente funcional.
 */
import { createClient as sbCreateClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
// Nova chave publicável do Supabase (sb_publishable_***)
const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || // compatibilidade com .env antigos
  ''

/** Indica se o Supabase está configurado no ambiente. */
export const isSupabaseConfigured =
  supabaseUrl.length > 0 &&
  supabasePublishableKey.length > 0 &&
  !supabaseUrl.includes('YOUR-PROJECT') &&
  !supabasePublishableKey.includes('YOUR-') &&
  !supabasePublishableKey.includes('***') // placeholder mascarado ainda não preenchido

let client: SupabaseClient | null = null

/**
 * Cliente Supabase para uso no browser.
 * Retorna null quando o Supabase não está configurado (modo demo).
 */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null
  if (!client) {
    client = sbCreateClient(supabaseUrl, supabasePublishableKey)
  }
  return client
}

export const supabase = getSupabase()
