import { useState } from "react"
import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { normalizeTodos } from "../utils/todos"
import { TodoBoard } from "./TodoBoard"

const Harness = ({ initial = [] }) => {
  const [todos, setTodos] = useState(() => normalizeTodos(initial))
  return <TodoBoard heading="Tasks" todos={todos} onChange={(change) => setTodos(change)} />
}

const taskList = () => screen.getByRole("list", { name: "Tasks" })
const names = () =>
  within(taskList()).getAllByRole("checkbox").map((box) => box.labels[0].textContent)

const add = (text) => userEvent.type(screen.getByLabelText("New task"), `${text}{enter}`)

const three = [
  { id: "1", task: "Write report", category: "Work", priority: "low" },
  { id: "2", task: "Buy milk", category: "Home" },
  { id: "3", task: "Call bank", isCompleted: true, priority: "high" },
]

test("adds a task with a due date, priority and category", () => {
  render(<Harness />)
  const form = screen.getByRole("form", { name: "Add a task" })
  fireEvent.change(within(form).getByLabelText("Due date"), { target: { value: "2000-01-01" } })
  userEvent.selectOptions(within(form).getByLabelText("Priority"), "high")
  userEvent.type(within(form).getByLabelText("Category"), "Work")
  add("File taxes")

  const list = within(taskList())
  expect(list.getByText(/^Overdue/)).toBeInTheDocument()
  expect(list.getByText("High priority")).toBeInTheDocument()
  expect(list.getByText("Work")).toBeInTheDocument()
  expect(screen.getByText("1 task left", { exact: false })).toHaveTextContent("1 overdue")
  expect(screen.getByLabelText("New task")).toHaveValue("")
  expect(screen.getByLabelText("New task")).toHaveFocus()
})

test("refuses empty and duplicate tasks", () => {
  render(<Harness initial={three} />)
  add("   ")
  expect(screen.getByRole("alert")).toHaveTextContent("Type a task first.")
  userEvent.clear(screen.getByLabelText("New task"))
  add("buy MILK")
  expect(screen.getByRole("alert")).toHaveTextContent("already on your list")
  expect(names()).toHaveLength(3)
})

test("edits a task inline and returns focus to the edit button", () => {
  render(<Harness initial={three} />)
  userEvent.click(screen.getByRole("button", { name: 'Edit "Buy milk"' }))
  const form = screen.getByRole("form", { name: "Edit task: Buy milk" })
  const input = within(form).getByLabelText("Task")
  expect(input).toHaveFocus()
  userEvent.clear(input)
  userEvent.type(input, "Buy oat milk{enter}")
  expect(names()).toContain("Buy oat milk")
  expect(screen.getByRole("button", { name: 'Edit "Buy oat milk"' })).toHaveFocus()
})

test("escape cancels an edit", () => {
  render(<Harness initial={three} />)
  userEvent.click(screen.getByRole("button", { name: 'Edit "Buy milk"' }))
  userEvent.type(screen.getByLabelText("Task"), " changed{esc}")
  expect(names()).toContain("Buy milk")
})

test("filters by status, category and search", () => {
  render(<Harness initial={three} />)
  userEvent.click(screen.getByRole("button", { name: /^Completed/ }))
  expect(names()).toEqual(["Call bank"])
  userEvent.click(screen.getByRole("button", { name: /^All/ }))
  userEvent.selectOptions(screen.getByLabelText("Show category"), "Home")
  expect(names()).toEqual(["Buy milk"])
  userEvent.selectOptions(screen.getByLabelText("Show category"), "")
  userEvent.type(screen.getByLabelText("Search"), "report")
  expect(names()).toEqual(["Write report"])
  userEvent.type(screen.getByLabelText("Search"), "zzz")
  expect(screen.getByText("No tasks match.")).toBeInTheDocument()
})

test("sorting by priority hides the reorder controls", () => {
  render(<Harness initial={three} />)
  userEvent.selectOptions(screen.getByLabelText("Sort by"), "priority")
  expect(names()).toEqual(["Call bank", "Buy milk", "Write report"])
  expect(screen.queryByRole("button", { name: /^Reorder/ })).not.toBeInTheDocument()
})

test("reorders with the arrow keys and keeps focus on the handle", () => {
  render(<Harness initial={three} />)
  const handle = () => screen.getByRole("button", { name: /^Reorder "Write report"/ })
  handle().focus()
  userEvent.keyboard("{arrowdown}")
  expect(names()).toEqual(["Buy milk", "Write report", "Call bank"])
  expect(handle()).toHaveFocus()
  expect(screen.getByRole("status")).toHaveTextContent('Moved "Write report" to position 2 of 3.')
})

test("reorders with the move buttons", () => {
  render(<Harness initial={three} />)
  userEvent.click(screen.getByRole("button", { name: 'Move "Call bank" up' }))
  expect(names()).toEqual(["Write report", "Call bank", "Buy milk"])
  expect(screen.getByRole("button", { name: 'Move "Write report" up' })).toBeDisabled()
})

test("reorders by dragging the handle onto another task", () => {
  render(<Harness initial={three} />)
  document.elementFromPoint = () => screen.getByText("Call bank")
  fireEvent.pointerDown(screen.getByRole("button", { name: /^Reorder "Write report"/ }))
  fireEvent.pointerMove(window)
  fireEvent.pointerUp(window)
  expect(names()).toEqual(["Buy milk", "Call bank", "Write report"])
  delete document.elementFromPoint
})

test("deletes a task, moves focus to the next one and can undo", () => {
  render(<Harness initial={three} />)
  userEvent.click(screen.getByRole("button", { name: 'Delete "Write report"' }))
  expect(names()).toEqual(["Buy milk", "Call bank"])
  expect(screen.getByRole("checkbox", { name: "Buy milk" })).toHaveFocus()
  userEvent.click(screen.getByRole("button", { name: "Undo" }))
  expect(names()).toEqual(["Write report", "Buy milk", "Call bank"])
})

test("clears completed tasks and can undo", () => {
  render(<Harness initial={three} />)
  userEvent.click(screen.getByRole("button", { name: "Clear completed (1)" }))
  expect(names()).toEqual(["Write report", "Buy milk"])
  expect(screen.getByRole("button", { name: "Clear completed" })).toBeDisabled()
  userEvent.click(screen.getByRole("button", { name: "Undo" }))
  expect(names()).toHaveLength(3)
})
