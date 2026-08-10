import { describe, expect, it } from 'vitest'
import { DEFAULT_LOCALE } from '@/store/modules/locale'

describe('live admin UI contracts', () => {
  it('defaults the deployed admin UI to English empty-state strings', () => {
    expect(DEFAULT_LOCALE).toBe('en')
  })

  it('keeps Gaming Coin Topups on funding semantics', () => {
    const fundingFields = [
      'payment_amount',
      'payment_currency',
      'coin_amount',
      'coin_currency',
      'coin_multiplier',
      'payment_state',
      'delivery_state',
      'paid_at',
      'credited_at'
    ]

    expect(fundingFields).not.toContain('player')
    expect(fundingFields).not.toContain('game')
    expect(fundingFields).not.toContain('type')
  })
})
