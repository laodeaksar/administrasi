import { randomUUID } from 'node:crypto'
import { hashPassword } from 'better-auth/crypto'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { closeDb, getDb, isDatabaseConfigured } from '@/server/db/client'
import { accounts, schoolSettings, users } from '@/server/db/schema'
import { passwordSchema } from '@/shared/schemas/password'

// Skema validasi variabel lingkungan untuk pembuatan akun Admin pertama
const seedEnvSchema = z.object({
  name: z.string().trim().min(2, 'SEED_ADMIN_NAME minimal 2 karakter'),
  email: z.string().trim().email('SEED_ADMIN_EMAIL harus berupa alamat email yang valid'),
  password: passwordSchema,
})

// Skrip seed sekali jalan: membuat akun Admin pertama dari pengaturan lingkungan
// Kata sandi diperiksa dengan aturan passwordSchema yang sama dan tidak pernah dicetak di log.
async function runSeed() {
  if (!isDatabaseConfigured()) {
    console.error(
      '[Seed] DATABASE_URL belum diisi. Tambahkan alamat koneksi PostgreSQL (Supabase) ke .env atau Secrets.',
    )
    process.exitCode = 1
    return
  }

  const parsedEnv = seedEnvSchema.safeParse({
    name: process.env.SEED_ADMIN_NAME?.trim() || 'Administrator Sekolah',
    email: process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() ?? '',
    password: process.env.SEED_ADMIN_PASSWORD ?? '',
  })

  if (!parsedEnv.success) {
    console.error('[Seed] Pengaturan lingkungan akun Admin belum memenuhi syarat:')
    for (const issue of parsedEnv.error.issues) {
      const fieldLabel = issue.path.join('.') || 'env'
      console.error(`  - ${fieldLabel}: ${issue.message}`)
    }
    process.exitCode = 1
    return
  }

  const { name, email, password } = parsedEnv.data
  const db = getDb()

  // Pastikan baris tunggal pengaturan_sekolah tersedia dengan nilai kosong (tanpa nilai bawaan untuk penilaian/presensi)
  await db
    .insert(schoolSettings)
    .values({ id: 1 })
    .onConflictDoNothing({ target: schoolSettings.id })

  const existingUser = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)

  if (existingUser[0]) {
    console.log(
      `[Seed] Akun Admin (${email}) sudah tersedia di database. Tidak ada data yang ditimpa.`,
    )
    return
  }

  const userId = randomUUID()
  const accountId = randomUUID()
  const hashedPassword = await hashPassword(password)
  const now = new Date()

  await db.transaction(async (tx) => {
    await tx.insert(users).values({
      id: userId,
      name,
      email,
      emailVerified: true,
      role: 'admin',
      // Usulan: akun Admin dari seed wajib mengganti kata sandi saat login pertama
      mustChangePassword: true,
      createdAt: now,
      updatedAt: now,
    })

    await tx.insert(accounts).values({
      id: accountId,
      accountId: userId,
      providerId: 'credential',
      userId,
      password: hashedPassword,
      createdAt: now,
      updatedAt: now,
    })
  })

  console.log(
    `[Seed] Akun Admin pertama (${email}) berhasil dibuat dengan status wajib ganti kata sandi aktif.`,
  )
}

runSeed()
  .catch((error) => {
    console.error('[Seed] Gagal menjalankan seed:', error instanceof Error ? error.message : 'Unknown error')
    process.exitCode = 1
  })
  .finally(async () => {
    await closeDb()
  })
