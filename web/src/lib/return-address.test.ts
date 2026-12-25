import { describe, expect, it } from 'vitest'
import { returnAddress } from './return-address'

describe('returnAddress', () => {
  it.each(['/', '/account', '/invitations/abc?from=email#top'])('takes %s', (address) => {
    expect(returnAddress(address)).toBe(address)
  })

  it.each([
    'https://example.com',
    '//example.com',
    '/\\example.com',
    '/\t/example.com',
    '/\n/example.com',
    '/.//example.com',
    'javascript:alert(1)',
    'account',
    '',
    undefined,
    42,
  ])('refuses %j', (address) => {
    expect(returnAddress(address)).toBeUndefined()
  })
})
