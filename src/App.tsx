import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import Grid from '@/screens/Grid'
import Home from '@/screens/Home'
import Question from '@/screens/Question'

// Placeholder for `results`/`study` screens and for the exam screens until they are built.
function ComingSoon() {
  return (
    <main className="p-4">
      <h1 className="text-2xl font-bold">Em breve</h1>
    </main>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/attempt/:id" element={<Question />} />
        <Route path="/attempt/:id/grid" element={<Grid />} />
        <Route path="/result/:id" element={<ComingSoon />} />
        <Route path="/em-breve/:section" element={<ComingSoon />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
