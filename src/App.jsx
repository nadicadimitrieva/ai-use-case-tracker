import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import Dashboard from './pages/Dashboard'
import EditUseCase from './pages/EditUseCase'
import Login from './pages/Login'
import MyUseCases from './pages/MyUseCases'
import NewUseCase from './pages/NewUseCase'
import Review from './pages/Review'
import Signup from './pages/Signup'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<MyUseCases />} />
              <Route path="/use-cases/new" element={<NewUseCase />} />
              <Route path="/use-cases/:id/edit" element={<EditUseCase />} />
            </Route>

            <Route element={<ProtectedRoute managerOnly />}>
              <Route path="/review" element={<Review />} />
              <Route path="/dashboard" element={<Dashboard />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
