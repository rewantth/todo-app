import { useEffect, useState } from "react"
import axios from "axios"
import { Link, useNavigate } from "react-router-dom"

const FIELDS = [
  { name: "firstname", label: "First name", type: "text", autoComplete: "given-name" },
  { name: "lastname", label: "Last name", type: "text", autoComplete: "family-name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "password", label: "Password", type: "password", autoComplete: "new-password" },
]

export const Signup = () => {
  const navigate = useNavigate()
  const [values, setValues] = useState({ firstname: "", lastname: "", email: "", password: "" })
  const [errorMessage, setErrorMessage] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    document.title = "Sign up | Todo App"
  }, [])

  const signupHandler = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setBusy(true)
    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/auth/signup`, values)
      navigate("/login", { state: { message: "Account created. You can log in now." } })
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Could not reach the server. Check your connection and try again.")
      setBusy(false)
    }
  }

  return (
    <main className="auth-form-container">
      <h1>Sign up</h1>
      {errorMessage && <p className="error-message" role="alert">{errorMessage}</p>}
      <form onSubmit={signupHandler} className="vertical-form">
        {FIELDS.map(({ name, label, type, autoComplete }) => (
          <div className="vertical-field" key={name}>
            <label htmlFor={name}>{label}</label>
            <input
              id={name}
              required
              type={type}
              autoComplete={autoComplete}
              aria-describedby={name === "password" ? "password-rules" : undefined}
              value={values[name]}
              onChange={(event) => setValues((current) => ({ ...current, [name]: event.target.value }))}
            />
          </div>
        ))}
        <p id="password-rules" className="hint">
          At least 9 characters, with an uppercase letter, a lowercase letter, a number and a symbol. No spaces.
        </p>
        <button type="submit" className="main-button" disabled={busy}>{busy ? "Creating account..." : "Sign up"}</button>
      </form>
      <Link className="text-link" to="/login">I already have an account</Link>
      <Link className="text-link" to="/">Back to the start page</Link>
    </main>
  )
}
