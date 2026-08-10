export const platformStatusLabel = (value?: string | null): string => {
  if (value === 'active') return 'Aktif'
  return 'Nonaktif'
}

export const platformReadinessLabel = (value?: string | null): string =>
  ({
    ready: 'Siap',
    configured: 'Dikonfigurasi',
    connected: 'Terhubung',
    pending: 'Pending',
    processing: 'Memproses',
    error: 'Error',
    not_configured: 'Belum Dikonfigurasi',
    missing: 'Belum tersedia'
  })[value || 'not_configured'] || 'Belum Dikonfigurasi'

export const platformCredentialLabel = (value?: string | null): string =>
  value === 'configured' ? 'Dikonfigurasi' : 'Belum tersedia'
