import axios from "axios"
import { useContext, useEffect, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { AuthContext } from "../context/auth.context"

const OFFLINE_MESSAGE = "Could not reach the server. Check your connection and try again."

export const Login = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { storeToken, authenticateUser } = useContext(AuthContext)

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [busy, setBusy] = useState(false)
  // Passed along after signing up or when a session expires.
  const [notice, setNotice] = useState(location.state?.message || "")

  useEffect(() => {
    document.title = "Log in | Todo App"
  }, [])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setNotice("")
    setBusy(true)
    try {
      const response = await axios.post(`${process.env.REACT_APP_API_URL}/auth/login`, { email, password })
      storeToken(response.data.authToken)
      if (await authenticateUser()) {
        navigate("/")
        return
      }
      setErrorMessage(OFFLINE_MESSAGE)
    } catch (error) {
      setErrorMessage(error.response?.data?.message || OFFLINE_MESSAGE)
    }
    setBusy(false)
  }

  return (
    <main className="auth-form-container">
      <h1>Log in</h1>
      {notice && <p className="info-message" role="status">{notice}</p>}
      {errorMessage && <p className="error-message" role="alert">{errorMessage}</p>}
      <form onSubmit={handleSubmit} className="vertical-form">
        <label htmlFor="email">Email</label>
        <input id="email" required autoComplete="email" type="email" value={email}
          onChange={(event) => setEmail(event.target.value)} />
        <label htmlFor="password">Password</label>
        <input id="password" required autoComplete="current-password" type="password" value={password}
          onChange={(event) => setPassword(event.target.value)} />
        <button type="submit" className="main-button" disabled={busy}>{busy ? "Logging in..." : "Log in"}</button>
      </form>
      <Link className="text-link" to="/signup">Create an account</Link>
      <Link className="text-link" to="/">Back to the start page</Link>
    </main>
  )
}
