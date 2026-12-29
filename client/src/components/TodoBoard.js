import { useCallback, useEffect, useRef, useState } from "react"
import {
  addTodo,
  categoriesOf,
  filterTodos,
  isDuplicate,
  isOverdue,
  moveTodo,
  removeTodos,
  restoreTodos,
  sortTodos,
  todayString,
  toggleTodo,
  updateTodo,
} from "../utils/todos"
import { useDragReorder } from "../hooks/useDragReorder"
import { AddTaskForm } from "./AddTaskForm"
import { TodoItem } from "./TodoItem"

const STATUSES = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
]

const EMPTY_MESSAGES = {
  all: "No tasks yet. Add your first one above.",
  active: "Nothing left to do.",
  completed: "No completed tasks yet.",
}

const DUPLICATE_MESSAGE = "That task is already on your list."
const EMPTY_TASK_MESSAGE = "Type a task first."

export const TodoBoard = ({ heading, todos, onChange }) => {
  const [status, setStatus] = useState("all")
  const [category, setCategory] = useState("")
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState("manual")
  const [editingId, setEditingId] = useState(null)
  const [removed, setRemoved] = useState([])
  const [announcement, setAnnouncement] = useState("")
  const [focusRequest, setFocusRequest] = useState(null)

  const addInputRef = useRef(null)
  const listRef = useRef(null)

  const today = todayString()
  const categories = categoriesOf(todos)
  const activeCategory = categories.includes(category) ? category : ""
  const scoped = filterTodos(todos, { category: activeCategory, query })
  const visible = sortTodos(filterTodos(scoped, { status }), sort)
  const canReorder = sort === "manual"

  const remaining = todos.filter((todo) => !todo.isCompleted).length
  const overdue = todos.filter((todo) => isOverdue(todo, today)).length
  const completed = todos.filter((todo) => todo.isCompleted)
  const counts = {
    all: scoped.length,
    active: scoped.filter((todo) => !todo.isCompleted).length,
    completed: scoped.filter((todo) => todo.isCompleted).length,
  }

  // Move focus after a row changes, so keyboard users are not dropped at the top of the page.
  useEffect(() => {
    if (!focusRequest) return
    const rows = Array.from(listRef.current?.querySelectorAll("[data-todo-id]") || [])
    const row = rows.find((element) => element.dataset.todoId === focusRequest.id)
    let target = row?.querySelector(`[data-control="${focusRequest.control}"]`)
    if (target?.disabled) target = row.querySelector('[data-control="handle"]')
    const fallback = addInputRef.current
    ;(target || fallback)?.focus()
    setFocusRequest(null)
  }, [focusRequest])

  const focusNeighbour = (id) => {
    const index = visible.findIndex((todo) => todo.id === id)
    const neighbour = visible[index + 1] || visible[index - 1]
    setFocusRequest({ id: neighbour?.id, control: "toggle" })
  }

  const handleAdd = ({ task, dueDate, priority, category: chosen }) => {
    if (!task.trim()) return EMPTY_TASK_MESSAGE
    if (isDuplicate(todos, task)) return DUPLICATE_MESSAGE
    // File it under the category being viewed, and make sure the new task is visible.
    const fields = { task, dueDate, priority, category: chosen.trim() || activeCategory }
    onChange((list) => addTodo(list, fields))
    if (status === "completed") setStatus("all")
    if (activeCategory && fields.category !== activeCategory) setCategory("")
    setQuery("")
    setAnnouncement(`Added "${task.trim()}".`)
    return ""
  }

  const handleSave = (todo, values) => {
    if (!values.task.trim()) return EMPTY_TASK_MESSAGE
    if (isDuplicate(todos, values.task, todo.id)) return DUPLICATE_MESSAGE
    const changes = { ...values, task: values.task.trim(), category: values.category.trim() }
    onChange((list) => updateTodo(list, todo.id, changes))
    setEditingId(null)
    setAnnouncement(`Saved "${changes.task}".`)
    setFocusRequest({ id: todo.id, control: "edit" })
    return ""
  }

  const handleCancel = (id) => {
    setEditingId(null)
    setFocusRequest({ id, control: "edit" })
  }

  const handleToggle = (todo) => {
    if (status !== "all") focusNeighbour(todo.id)
    onChange((list) => toggleTodo(list, todo.id))
    setAnnouncement(`"${todo.task}" marked ${todo.isCompleted ? "not done" : "done"}.`)
  }

  const remove = (ids, message) => {
    const result = removeTodos(todos, ids)
    onChange((list) => removeTodos(list, ids).remaining)
    setRemoved(result.removed)
    setAnnouncement(message)
  }

  const handleDelete = (todo) => {
    focusNeighbour(todo.id)
    remove([todo.id], `Deleted "${todo.task}".`)
  }

  const handleClearCompleted = () => {
    const count = completed.length
    remove(completed.map((todo) => todo.id), `Cleared ${count} completed ${count === 1 ? "task" : "tasks"}.`)
    addInputRef.current?.focus()
  }

  const handleUndo = () => {
    onChange((list) => restoreTodos(list, removed))
    setRemoved([])
    setAnnouncement("Restored.")
    addInputRef.current?.focus()
  }

  const reorder = useCallback(
    (fromId, toId) => {
      const moved = todos.find((todo) => todo.id === fromId)
      const next = moveTodo(todos, fromId, toId)
      onChange((list) => moveTodo(list, fromId, toId))
      const position = next.findIndex((todo) => todo.id === fromId) + 1
      setAnnouncement(`Moved "${moved?.task}" to position ${position} of ${next.length}.`)
    },
    [todos, onChange]
  )

  const drag = useDragReorder(reorder)

  // With a filter on, moving steps over the rows that are visible.
  const handleMove = (todo, offset, control) => {
    const target = visible[visible.indexOf(todo) + offset]
    if (!target) return
    reorder(todo.id, target.id)
    setFocusRequest({ id: todo.id, control })
  }

  const dragClass = (todo) => {
    if (!drag.dragId) return ""
    if (todo.id === drag.dragId) return "is-dragging"
    if (todo.id !== drag.overId) return ""
    const from = todos.findIndex((item) => item.id === drag.dragId)
    const to = todos.findIndex((item) => item.id === todo.id)
    return from < to ? "drop-after" : "drop-before"
  }

  const filtering = Boolean(query.trim() || activeCategory)

  return (
    <section className="board" aria-labelledby="board-heading">
      <div className="board-heading">
        <h1 id="board-heading">{heading}</h1>
        <p className="summary">
          {remaining} {remaining === 1 ? "task" : "tasks"} left
          {overdue > 0 && <span className="overdue-count">, {overdue} overdue</span>}
        </p>
      </div>

      <AddTaskForm ref={addInputRef} onAdd={handleAdd} categories={categories} />

      <div className="toolbar">
        <div className="status-filter" role="group" aria-label="Filter by status">
          {STATUSES.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}>
              {label} <span className="count">{counts[value]}</span>
            </button>
          ))}
        </div>
        <div className="toolbar-fields">
          <div className="field search-field">
            <label htmlFor="search">Search</label>
            <input id="search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="category-filter">Show category</label>
            <select id="category-filter" value={activeCategory} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {categories.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="sort">Sort by</label>
            <select id="sort" value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="manual">My order</option>
              <option value="due">Due date</option>
              <option value="priority">Priority</option>
            </select>
          </div>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="empty-state">{filtering ? "No tasks match." : EMPTY_MESSAGES[status]}</p>
      ) : (
        <ul className="todo-list" ref={listRef} aria-label="Tasks">
          {visible.map((todo, index) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              today={today}
              categories={categories}
              isEditing={editingId === todo.id}
              canReorder={canReorder}
              isFirst={index === 0}
              isLast={index === visible.length - 1}
              dragClass={dragClass(todo)}
              onToggle={() => handleToggle(todo)}
              onDelete={() => handleDelete(todo)}
              onStartEdit={() => setEditingId(todo.id)}
              onSave={(values) => handleSave(todo, values)}
              onCancel={() => handleCancel(todo.id)}
              onMove={(offset, control) => handleMove(todo, offset, control)}
              onDragStart={(event) => drag.start(todo.id, event)}
            />
          ))}
        </ul>
      )}

      <div className="board-footer">
        {removed.length > 0 && (
          <p className="undo-bar">
            Removed {removed.length === 1 ? `"${removed[0].todo.task}"` : `${removed.length} tasks`}.
            <button type="button" className="plain-button" onClick={handleUndo}>Undo</button>
          </p>
        )}
        <button type="button" className="plain-button clear-completed" disabled={completed.length === 0} onClick={handleClearCompleted}>
          Clear completed{completed.length > 0 && ` (${completed.length})`}
        </button>
      </div>

      <p className="sr-only" role="status">{announcement}</p>
    </section>
  )
}
