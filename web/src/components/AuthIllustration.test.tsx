import { render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { AuthIllustration } from './AuthIllustration'

it('is hidden from screen readers, and each copy has its own ids', () => {
  const { container } = render(
    <>
      <AuthIllustration />
      <AuthIllustration />
    </>,
  )

  for (const drawing of container.querySelectorAll('svg')) {
    expect(drawing).toHaveAttribute('aria-hidden', 'true')
  }
  const ids = [...container.querySelectorAll('[id]')].map((element) => element.id)
  expect(ids).toHaveLength(4)
  expect(new Set(ids).size).toBe(4)
})
