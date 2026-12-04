import { Hono } from 'hono'
import { getAuth } from '@/server/auth'
import { getDatabaseHealth } from '@/server/db/bootstrap'
import { isDatabaseConfigured } from '@/server/db/client'
import { authRoutes } from '@/server/modules/auth/routes'
import { settingsRoutes } from '@/server/modules/settings/routes'
import { userManagementRoutes } from '@/server/modules/user-management/routes'

// Aplikasi Hono utama yang berjalan di dalam TanStack Start (satu proyek, satu deployment)
export const apiApp = new Hono().basePath('/api')

// Endpoint pemeriksaan kesiapan database & migrasi awal (tanpa data sensitif)
apiApp.get('/kesehatan', async (c) => {
  const health = await getDatabaseHealth()
  return c.json(health, health.ok ? 200 : 503)
})

// Menolak pendaftaran mandiri pada jalur Better Auth sebagai lapisan pengaman tambahan
apiApp.all('/auth/sign-up/*', (c) => {
  return c.json(
    {
      code: 'FORBIDDEN',
      message: 'Pendaftaran mandiri tidak tersedia. Akun dibuat oleh Admin sekolah.',
    },
    403,
  )
})

// Jalur bawaan Better Auth (/api/auth/*)
apiApp.all('/auth/*', async (c) => {
  if (!isDatabaseConfigured()) {
    return c.json(
      {
        code: 'DATABASE_NOT_CONFIGURED',
        message: 'Koneksi database belum diatur.',
      },
      503,
    )
  }
  return getAuth().handler(c.req.raw)
})

// Modul autentikasi aplikasi (email/NISN, ganti kata sandi, keluar, verifikasi peran)
apiApp.route('/autentikasi', authRoutes)

// Modul pengaturan Admin & manajemen akun pengguna (dipasang berurutan dari jalur lebih spesifik)
apiApp.route('/pengaturan/pengguna', userManagementRoutes)
apiApp.route('/pengaturan', settingsRoutes)

// Penanganan endpoint API yang tidak ditemukan
apiApp.notFound((c) => {
  return c.json(
    {
      code: 'NOT_FOUND',
      message: 'Endpoint API tidak ditemukan.',
    },
    404,
  )
})

// Penanganan error tak terduga di API agar tidak membocorkan detail internal
apiApp.onError((error, c) => {
  console.error('[API Error]', error instanceof Error ? error.message : 'Unknown error')
  return c.json(
    {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Terjadi kendala pada server. Silakan coba lagi beberapa saat.',
    },
    500,
  )
})
