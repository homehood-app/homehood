import { render, screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { resetDevice } from '@/test/render-app'
import { WelcomePanel } from './WelcomePanel'

beforeEach(() => resetDevice())

it('says what Homehood is for, and hides the example tasks from screen readers', () => {
  render(<WelcomePanel />)

  expect(screen.getByText('A casa é de todos. As tarefas também.')).toBeInTheDocument()
  expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  for (const task of ['Regar as plantas', 'Levar o lixo', 'Lavar a roupa']) {
    expect(screen.getByText(task).closest('[aria-hidden="true"]')).not.toBeNull()
  }
})
