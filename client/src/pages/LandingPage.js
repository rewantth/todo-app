import { useEffect } from "react"
import { Link } from "react-router-dom"
import { ThemeToggle } from "../components/ThemeToggle"
import "../styles/LandingPage.css"

export const LandingPage = () => {
  useEffect(() => {
    document.title = "Todo App"
  }, [])

  return (
    <div className="LandingPage">
      <header>
        <h1>Hello there, <br /> welcome to this <span className="gradient-text">Todo Application</span></h1>
        <p className="subheading">A to-do list with due dates, priorities and categories.</p>
        <nav className="links-container" aria-label="Get started">
          <Link className="standard-button login-link" to="/login">Log in</Link>
          <Link className="standard-button signup-link" to="/signup">Sign up</Link>
          <ThemeToggle />
        </nav>
        <p><Link className="text-link" to="/guest">Try it without an account</Link></p>
      </header>
      <main>
        <hr />
        <p>
          Keep your tasks in the order you want them. Give them a date and a priority, group them by
          category, and search when the list gets long.
        </p>
        <p>
          With an account your tasks follow you between devices. Without one they stay in this browser.
        </p>
      </main>
    </div>
  )
}
