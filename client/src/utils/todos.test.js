import {
  addTodo, categoriesOf, dueLabel, filterTodos, isDuplicate, isOverdue, moveTodo,
  normalizeTodos, removeTodos, restoreTodos, sortTodos, toApiTodo, todayString,
} from "./todos"

const make = (id, extra = {}) => ({
  id, task: id, isCompleted: false, dueDate: "", priority: "normal", category: "", ...extra,
})
const ids = (list) => list.map((todo) => todo.id)

test("fills in defaults for tasks saved before the new fields existed", () => {
  const [todo] = normalizeTodos([{ _id: "abc", task: " Old ", isCompleted: true }])
  expect(todo).toEqual({
    id: "abc", serverId: "abc", task: "Old", isCompleted: true,
    dueDate: "", priority: "normal", category: "",
  })
})

test("drops blank or malformed tasks", () => {
  expect(normalizeTodos([{ task: "  " }, null, { task: 4 }, { task: "ok", priority: "urgent", dueDate: "soon" }]))
    .toEqual([expect.objectContaining({ task: "ok", priority: "normal", dueDate: "" })])
  expect(normalizeTodos("not a list")).toEqual([])
})

test("sends _id only for tasks the server already knows", () => {
  expect(toApiTodo(make("a", { serverId: "a" }))).toHaveProperty("_id", "a")
  const [added] = addTodo([], { task: "new" })
  expect(toApiTodo(added)).not.toHaveProperty("_id")
  expect(toApiTodo(added)).not.toHaveProperty("id")
})

test("finds duplicates without regard to case, ignoring the task being edited", () => {
  const todos = [make("Milk")]
  expect(isDuplicate(todos, " milk ")).toBe(true)
  expect(isDuplicate(todos, "milk", "Milk")).toBe(false)
})

test("moves a task up or down to another task's position", () => {
  const todos = [make("a"), make("b"), make("c")]
  expect(ids(moveTodo(todos, "a", "c"))).toEqual(["b", "c", "a"])
  expect(ids(moveTodo(todos, "c", "a"))).toEqual(["c", "a", "b"])
  expect(moveTodo(todos, "a", "missing")).toBe(todos)
})

test("restores removed tasks to their old positions", () => {
  const todos = [make("a"), make("b"), make("c"), make("d")]
  const { remaining, removed } = removeTodos(todos, ["b", "d"])
  expect(ids(remaining)).toEqual(["a", "c"])
  expect(ids(restoreTodos(remaining, removed))).toEqual(["a", "b", "c", "d"])
})

test("filters by status, category and search text together", () => {
  const todos = [
    make("report", { category: "Work" }),
    make("shopping", { category: "Home", isCompleted: true }),
    make("email", { category: "Work", isCompleted: true }),
  ]
  expect(ids(filterTodos(todos, { status: "completed", category: "Work" }))).toEqual(["email"])
  expect(ids(filterTodos(todos, { query: "HOME" }))).toEqual(["shopping"])
  expect(categoriesOf(todos)).toEqual(["Home", "Work"])
})

test("sorts by due date and priority without changing the saved order", () => {
  const todos = [make("none"), make("later", { dueDate: "2030-02-01", priority: "low" }), make("soon", { dueDate: "2030-01-01", priority: "high" })]
  expect(ids(sortTodos(todos, "due"))).toEqual(["soon", "later", "none"])
  expect(ids(sortTodos(todos, "priority"))).toEqual(["soon", "none", "later"])
  expect(ids(todos)).toEqual(["none", "later", "soon"])
})

test("describes due dates relative to today", () => {
  const today = "2030-03-10"
  expect(dueLabel(make("a", { dueDate: "2030-03-10" }), today)).toBe("Due today")
  expect(dueLabel(make("a", { dueDate: "2030-03-11" }), today)).toBe("Due tomorrow")
  expect(dueLabel(make("a", { dueDate: "2030-03-09" }), today)).toBe("Overdue, Mar 9")
  expect(dueLabel(make("a", { dueDate: "2031-01-02" }), today)).toBe("Due Jan 2, 2031")
  expect(isOverdue(make("a", { dueDate: "2030-03-09", isCompleted: true }), today)).toBe(false)
})

test("uses the local calendar date for today", () => {
  expect(todayString(new Date(2030, 0, 5, 23, 59))).toBe("2030-01-05")
})
