import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: HomePage,
})

function HomePage() {
  return (
    <section>
      <h1>Welcome to Homehood</h1>
      <p>The app is up and running.</p>
    </section>
  )
}
