/** What a person does to sign up, for the tests of its pages. */
import { screen } from '@testing-library/react'
import { requests } from './fake-api'
import type { renderApp } from './render-app'

type User = ReturnType<typeof renderApp>['user']

export async function signUp(
  user: User,
  { email = 'ana@example.com', password = 'uma senha' } = {},
) {
  await user.type(await screen.findByLabelText('Nome'), 'Ana Ribeiro')
  await user.type(screen.getByLabelText('E-mail'), email)
  await user.type(screen.getByLabelText('Senha'), password)
  await user.click(screen.getByRole('button', { name: 'Criar conta' }))
}

export async function typeCode(user: User, code: string) {
  await user.type(await screen.findByLabelText('Código'), code)
  await user.click(screen.getByRole('button', { name: 'Confirmar' }))
}

/** The requests to a route. */
export const asked = (route: string) => requests.filter((request) => request.route === route)
