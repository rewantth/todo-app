import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import App from "./App"
import { AuthProviderWrapper } from "./context/auth.context"
import { ThemeProviderWrapper } from "./context/theme.context"
import { GUEST_STORAGE_KEY } from "./hooks/useGuestTodos"

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProviderWrapper>
        <AuthProviderWrapper>
          <App />
        </AuthProviderWrapper>
      </ThemeProviderWrapper>
    </MemoryRouter>
  )

beforeEach(() => {
  localStorage.clear()
  document.body.className = ""
})

test("the landing page leads into guest mode", () => {
  renderAt("/")
  userEvent.click(screen.getByRole("link", { name: "Try it without an account" }))
  expect(screen.getByRole("heading", { name: "Your tasks" })).toBeInTheDocument()
})

test("guest tasks are still there after a reload", () => {
  const first = renderAt("/guest")
  userEvent.type(screen.getByLabelText("New task"), "Water plants{enter}")
  first.unmount()

  renderAt("/guest")
  expect(screen.getByRole("checkbox", { name: "Water plants" })).toBeInTheDocument()
})

test("damaged storage does not break the page", () => {
  localStorage.setItem(GUEST_STORAGE_KEY, "{not json")
  renderAt("/guest")
  expect(screen.getByText("No tasks yet. Add your first one above.")).toBeInTheDocument()
})

test("the dark mode choice is remembered", () => {
  const first = renderAt("/guest")
  const toggle = screen.getByRole("button", { name: "Dark mode" })
  expect(toggle).toHaveAttribute("aria-pressed", "true")
  userEvent.click(toggle)
  expect(document.body).not.toHaveClass("darkmode")
  first.unmount()

  renderAt("/guest")
  expect(screen.getByRole("button", { name: "Dark mode" })).toHaveAttribute("aria-pressed", "false")
})

test("form fields have labels", () => {
  renderAt("/signup")
  for (const label of ["First name", "Last name", "Email", "Password"]) {
    expect(screen.getByLabelText(label)).toBeRequired()
  }
})
