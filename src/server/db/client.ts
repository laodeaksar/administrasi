import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

export type AppDatabase = PostgresJsDatabase<typeof schema>

let cachedSqlClient: postgres.Sql | null = null
let cachedDb: AppDatabase | null = null

// Memeriksa apakah alamat koneksi PostgreSQL sudah diisi di pengaturan lingkungan
export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim())
}

// Mengembalikan instance koneksi Drizzle PostgreSQL secara lazy agar aplikasi tidak crash saat .env belum diisi
export function getDb(): AppDatabase {
  if (cachedDb) {
    return cachedDb
  }

  const databaseUrl = process.env.DATABASE_URL?.trim()
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL belum diatur. Isi alamat koneksi PostgreSQL (Supabase) di pengaturan lingkungan (.env atau Secrets).',
    )
  }

  // prepare: false direkomendasikan untuk Supabase Transaction Pooler (port 6543)
  cachedSqlClient = postgres(databaseUrl, {
    prepare: false,
    max: 5,
  })

  cachedDb = drizzle(cachedSqlClient, { schema })
  return cachedDb
}

// Menutup koneksi database secara bersih (dipakai oleh skrip seed sekali jalan)
export async function closeDb(): Promise<void> {
  if (cachedSqlClient) {
    await cachedSqlClient.end()
    cachedSqlClient = null
    cachedDb = null
  }
}
