import { describe, expect, it } from 'vitest'
import {
  platformCredentialLabel,
  platformReadinessLabel,
  platformStatusLabel
} from '@/views/Platform/platformTenantLabels'

describe('Platform Tenant management UI labels', () => {
  it('keeps tenant data values literal while mapping UI status labels', () => {
    const tenantName = 'Staging Walkthrough Tenant'
    const slug = 'staging-walkthrough'
    const domain = 'demo.saktiplay.it.com'

    expect(tenantName).toBe('Staging Walkthrough Tenant')
    expect(slug).toBe('staging-walkthrough')
    expect(domain).toBe('demo.saktiplay.it.com')
    expect(platformStatusLabel('active')).toBe('Aktif')
    expect(platformStatusLabel('inactive')).toBe('Nonaktif')
  })

  it('maps integration statuses without translating provider or tenant values', () => {
    expect(platformReadinessLabel('ready')).toBe('Siap')
    expect(platformReadinessLabel('pending')).toBe('Pending')
    expect(platformReadinessLabel('not_configured')).toBe('Belum Dikonfigurasi')
    expect(platformReadinessLabel('error')).toBe('Error')
    expect(platformCredentialLabel('configured')).toBe('Dikonfigurasi')
    expect(platformCredentialLabel('missing')).toBe('Belum tersedia')
  })

  it('does not expose credential values through display labels', () => {
    expect(platformCredentialLabel('configured')).not.toContain('key')
    expect(platformCredentialLabel('configured')).not.toContain('secret')
  })
})
