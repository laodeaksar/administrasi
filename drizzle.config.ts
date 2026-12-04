import { defineConfig } from 'drizzle-kit'

// Konfigurasi Drizzle Kit untuk membuat dan menjalankan migrasi PostgreSQL
export default defineConfig({
  schema: './src/server/db/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
  strict: true,
  verbose: true,
})
