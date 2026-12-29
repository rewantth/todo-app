import { useContext, useEffect } from "react"
import { Link } from "react-router-dom"
import { AuthContext, TOKEN_KEY } from "../context/auth.context"
import { ThemeToggle } from "../components/ThemeToggle"
import { TodoBoard } from "../components/TodoBoard"
import { useAccountTodos } from "../hooks/useAccountTodos"
import { useGuestTodos } from "../hooks/useGuestTodos"
import { readStorage } from "../utils/storage"
import "../styles/Home.css"

const Layout = ({ name, account, children }) => {
  useEffect(() => {
    document.title = "My tasks | Todo App"
  }, [])

  return (
    <div className="Home">
      <a className="skip-link" href="#content">Skip to tasks</a>
      <header className="app-header">
        <ThemeToggle />
        <span className="username">{name}</span>
        <div className="account-actions">{account}</div>
      </header>
      <main id="content" tabIndex={-1}>{children}</main>
    </div>
  )
}

export const AccountHome = () => {
  const { user, logoutUser, expireSession } = useContext(AuthContext)
  const authToken = readStorage(TOKEN_KEY)
  const { todos, update, loadState, saveState, retry, reload } = useAccountTodos(user._id, authToken, expireSession)

  const logout = () => {
    if (saveState === "error" && !window.confirm("Some changes have not been saved. Log out anyway?")) return
    logoutUser()
  }

  return (
    <Layout
      name={`${user.firstname} ${user.lastname}`}
      account={<button type="button" className="header-button" onClick={logout}>Log out</button>}
    >
      {loadState === "loading" && <p className="page-loading" role="status">Loading your tasks...</p>}
      {loadState === "error" && (
        <div className="notice" role="alert">
          <p>Your tasks could not be loaded.</p>
          <button type="button" className="main-button" onClick={reload}>Try again</button>
        </div>
      )}
      {loadState === "ready" && (
        <>
          {saveState === "error" && (
            <div className="notice" role="alert">
              <p>Your last change is not saved yet.</p>
              <button type="button" className="main-button" onClick={retry}>Retry</button>
            </div>
          )}
          <TodoBoard heading={`${user.firstname}'s tasks`} todos={todos} onChange={update} />
          <p className="save-state">
            {saveState === "saving" && "Saving..."}
            {saveState === "saved" && "All changes saved"}
          </p>
        </>
      )}
    </Layout>
  )
}

export const GuestHome = () => {
  const { todos, update, saveState, retry } = useGuestTodos()

  return (
    <Layout name="Guest" account={<Link className="header-button" to="/">Exit</Link>}>
      {saveState === "error" && (
        <div className="notice" role="alert">
          <p>This browser would not store your tasks. They will be lost when you close the page.</p>
          <button type="button" className="main-button" onClick={retry}>Retry</button>
        </div>
      )}
      <TodoBoard heading="Your tasks" todos={todos} onChange={update} />
      <p className="save-state">Guest tasks are saved in this browser only.</p>
    </Layout>
  )
}
