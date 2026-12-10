import { Button } from '@/components/ui/button'
import { questions } from '@/data/bank'

export default function App() {
  return (
    <main className="flex flex-col items-start gap-4 p-4">
      <h1 className="text-2xl font-bold">Simulados Nutri</h1>
      <p>{questions.length} questões carregadas</p>
      <Button>Começar</Button>
    </main>
  )
}
