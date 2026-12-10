import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import DraftReview from '@/screens/DraftReview'
import Grid from '@/screens/Grid'
import Home from '@/screens/Home'
import Mistakes from '@/screens/Mistakes'
import MistakesSession from '@/screens/MistakesSession'
import Performance from '@/screens/Performance'
import PracticeSession from '@/screens/PracticeSession'
import PracticeSetup from '@/screens/PracticeSetup'
import Question from '@/screens/Question'
import Result from '@/screens/Result'
import Review from '@/screens/Review'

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
        <Route path="/result/:id" element={<Result />} />
        <Route path="/result/:id/review/:index" element={<Review />} />
        <Route path="/mistakes" element={<Mistakes />} />
        <Route path="/mistakes/:id" element={<MistakesSession />} />
        <Route path="/practice" element={<PracticeSetup />} />
        <Route path="/practice/:id" element={<PracticeSession />} />
        <Route path="/performance" element={<Performance />} />
        <Route path="/review" element={<DraftReview />} />
        <Route path="/em-breve/:section" element={<ComingSoon />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
