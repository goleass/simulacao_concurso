import { useTheme } from '@/app/theme'
import { UpdatePrompt } from '@/components/UpdatePrompt'
import { Toaster } from '@/components/ui/sonner'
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
import Settings from '@/screens/Settings'

export default function App() {
  useTheme()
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
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <UpdatePrompt />
      <Toaster />
    </BrowserRouter>
  )
}
