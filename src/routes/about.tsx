import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/about')({
  component: AboutPage,
})

function AboutPage() {
  return (
    <section>
      <h1>About</h1>
      <p>
        Homehood is in early development. See the{' '}
        <a href="https://github.com/homehood-app/specs">specs</a> for what we
        are building.
      </p>
    </section>
  )
}
