import { BrowserRouter, Route, Routes } from 'react-router-dom'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<p className="p-8">AI Use-Case Tracker: coming soon.</p>} />
      </Routes>
    </BrowserRouter>
  )
}
