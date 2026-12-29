import React, { useContext } from "react"
import { Navigate, Route, Routes } from "react-router-dom"
import { AccountHome, GuestHome } from "./pages/Home"
import { Signup } from "./pages/Signup"
import { Login } from "./pages/Login"
import { AuthContext } from "./context/auth.context"
import { LandingPage } from "./pages/LandingPage"

function App() {
  const { isLoggedIn, isLoading } = useContext(AuthContext)

  const loading = <p className="page-loading" role="status">Loading...</p>
  const home = isLoggedIn ? <AccountHome /> : <LandingPage />
  const signedOutOnly = (page) => (isLoggedIn ? <Navigate to="/" replace /> : page)

  return (
    <Routes>
      <Route path="/" element={isLoading ? loading : home} />
      <Route path="/guest" element={<GuestHome />} />
      <Route path="/signup" element={signedOutOnly(<Signup />)} />
      <Route path="/login" element={signedOutOnly(<Login />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
