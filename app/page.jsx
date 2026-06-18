import Translator from './components/Translator'

export default function Page() {
  return (
    <main className="max-w-5xl mx-auto p-6">
      <h1 className="text-3xl font-semibold mb-6">Traducteur moderne</h1>
      <Translator />
    </main>
  )
}
