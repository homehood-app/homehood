import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Logo } from './Logo'

it('is read as one word', () => {
  const { container } = render(<Logo />)

  expect(screen.getByRole('img', { name: 'Homehood' })).toBeVisible()
  expect(container).toHaveTextContent(/^Homehood$/)
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
})

it('gives each icon on the page its own ids', () => {
  const { container } = render(
    <>
      <Logo />
      <Logo onSidebar />
    </>,
  )

  const ids = [...container.querySelectorAll('[id]')].map((element) => element.id)
  expect(ids).toHaveLength(5)
  expect(new Set(ids).size).toBe(5)
})
