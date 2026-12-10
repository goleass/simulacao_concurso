import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Button } from '@/components/ui/button'
import { questions } from '@/data/bank'

// Placeholder for `results`/`study` screens and for the exam screens until they are built.
function ComingSoon() {
  return (
    <main className="p-4">
      <h1 className="text-2xl font-bold">Em breve</h1>
    </main>
  )
}

// Stands in for the Home screen until it is built.
function HomePlaceholder() {
  return (
    <main className="flex flex-col items-start gap-4 p-4">
      <h1 className="text-2xl font-bold">Simulados Nutri</h1>
      <p>{questions.length} questões carregadas</p>
      <Button>Começar</Button>
    </main>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePlaceholder />} />
        <Route path="/attempt/:id" element={<ComingSoon />} />
        <Route path="/attempt/:id/grid" element={<ComingSoon />} />
        <Route path="/result/:id" element={<ComingSoon />} />
        <Route path="/em-breve/:section" element={<ComingSoon />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
