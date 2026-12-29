// Pure helpers for the task list. None of them mutate their input.

export const PRIORITIES = [
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
]

export const MAX_TASK_LENGTH = 80
export const MAX_CATEGORY_LENGTH = 40

const PRIORITY_RANK = { high: 0, normal: 1, low: 2 }
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export const makeId = () =>
  `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

// Accepts a task from the server or localStorage, including ones saved before
// due dates, priorities and categories existed. Returns null for unusable input.
export function normalizeTodo(raw) {
  if (!raw || typeof raw.task !== "string" || !raw.task.trim()) return null
  const todo = {
    id: raw._id || raw.id || makeId(),
    task: raw.task.trim(),
    isCompleted: Boolean(raw.isCompleted),
    dueDate: DATE_PATTERN.test(raw.dueDate) ? raw.dueDate : "",
    priority: Object.prototype.hasOwnProperty.call(PRIORITY_RANK, raw.priority) ? raw.priority : "normal",
    category: typeof raw.category === "string" ? raw.category.trim() : "",
  }
  if (raw._id) todo.serverId = raw._id
  else if (raw.serverId) todo.serverId = raw.serverId
  return todo
}

export const normalizeTodos = (list) =>
  Array.isArray(list) ? list.map(normalizeTodo).filter(Boolean) : []

// The shape the API expects. The server assigns _id to new tasks.
export const toApiTodo = ({ serverId, task, isCompleted, dueDate, priority, category }) => ({
  ...(serverId ? { _id: serverId } : {}),
  task,
  isCompleted,
  dueDate,
  priority,
  category,
})

export const isDuplicate = (todos, text, exceptId) => {
  const wanted = text.trim().toLowerCase()
  return todos.some((todo) => todo.id !== exceptId && todo.task.toLowerCase() === wanted)
}

export const addTodo = (todos, fields) => [
  ...todos,
  normalizeTodo({ ...fields, id: makeId(), isCompleted: false }),
]

export const updateTodo = (todos, id, changes) =>
  todos.map((todo) => (todo.id === id ? { ...todo, ...changes } : todo))

export const toggleTodo = (todos, id) =>
  todos.map((todo) => (todo.id === id ? { ...todo, isCompleted: !todo.isCompleted } : todo))

// Removes the given ids and records where each one was, so it can be put back.
export function removeTodos(todos, ids) {
  const removed = []
  const remaining = todos.filter((todo, index) => {
    if (!ids.includes(todo.id)) return true
    removed.push({ todo, index })
    return false
  })
  return { remaining, removed }
}

export function restoreTodos(todos, removed) {
  const result = [...todos]
  removed.forEach(({ todo, index }) => {
    if (!result.some((item) => item.id === todo.id)) {
      result.splice(Math.min(index, result.length), 0, todo)
    }
  })
  return result
}

// Moves one task to the position another currently occupies.
export function moveTodo(todos, fromId, toId) {
  const from = todos.findIndex((todo) => todo.id === fromId)
  const to = todos.findIndex((todo) => todo.id === toId)
  if (from < 0 || to < 0 || from === to) return todos
  const result = [...todos]
  const [moved] = result.splice(from, 1)
  result.splice(to, 0, moved)
  return result
}

export function filterTodos(todos, { status = "all", category = "", query = "" }) {
  const needle = query.trim().toLowerCase()
  return todos.filter((todo) => {
    if (status === "active" && todo.isCompleted) return false
    if (status === "completed" && !todo.isCompleted) return false
    if (category && todo.category !== category) return false
    if (needle && !`${todo.task} ${todo.category}`.toLowerCase().includes(needle)) return false
    return true
  })
}

export function sortTodos(todos, sort) {
  if (sort === "due") {
    // Undated tasks go last.
    return [...todos].sort((a, b) => (a.dueDate || "9999-99-99").localeCompare(b.dueDate || "9999-99-99"))
  }
  if (sort === "priority") {
    return [...todos].sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority])
  }
  return todos
}

export const categoriesOf = (todos) =>
  [...new Set(todos.map((todo) => todo.category).filter(Boolean))].sort((a, b) => a.localeCompare(b))

// Today in the user's own time zone. toISOString() would give the UTC date.
export function todayString(now = new Date()) {
  const pad = (value) => String(value).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export const isOverdue = (todo, today) =>
  Boolean(todo.dueDate) && !todo.isCompleted && todo.dueDate < today

export function dueLabel(todo, today) {
  if (!todo.dueDate) return ""
  const toUtc = (value) => {
    const [year, month, day] = value.split("-").map(Number)
    return Date.UTC(year, month - 1, day)
  }
  const days = Math.round((toUtc(todo.dueDate) - toUtc(today)) / 86400000)
  const date = new Date(toUtc(todo.dueDate)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
    ...(todo.dueDate.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  })
  if (todo.isCompleted) return `Due ${date}`
  if (days < 0) return `Overdue, ${date}`
  if (days === 0) return "Due today"
  if (days === 1) return "Due tomorrow"
  return `Due ${date}`
}
