import { useState } from "react"
import { dueLabel, isOverdue, MAX_TASK_LENGTH } from "../utils/todos"
import { CloseIcon, DownIcon, EditIcon, GripIcon, UpIcon } from "./Icons"
import { TaskFields } from "./TaskFields"

const EditForm = ({ todo, categories, onSave, onCancel }) => {
  const [values, setValues] = useState({
    task: todo.task,
    dueDate: todo.dueDate,
    priority: todo.priority,
    category: todo.category,
  })
  const [error, setError] = useState("")

  const change = (changes) => {
    setValues((current) => ({ ...current, ...changes }))
    setError("")
  }

  const submit = (event) => {
    event.preventDefault()
    setError(onSave(values))
  }

  const onKeyDown = (event) => {
    if (event.key === "Escape") onCancel()
  }

  return (
    <form className="edit-form" aria-label={`Edit task: ${todo.task}`} onSubmit={submit} onKeyDown={onKeyDown} noValidate>
      <label htmlFor={`edit-${todo.id}`} className="sr-only">Task</label>
      <input
        id={`edit-${todo.id}`}
        type="text"
        maxLength={MAX_TASK_LENGTH}
        autoFocus
        autoComplete="off"
        value={values.task}
        aria-invalid={Boolean(error)}
        onChange={(event) => change({ task: event.target.value })}
      />
      <TaskFields idPrefix={`edit-${todo.id}`} values={values} onChange={change} categories={categories} />
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="edit-actions">
        <button type="submit" className="main-button">Save</button>
        <button type="button" className="plain-button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export const TodoItem = ({
  todo,
  today,
  categories,
  isEditing,
  canReorder,
  isFirst,
  isLast,
  dragClass,
  onToggle,
  onDelete,
  onStartEdit,
  onSave,
  onCancel,
  onMove,
  onDragStart,
}) => {
  const checkboxId = `done-${todo.id}`
  const due = dueLabel(todo, today)

  const onHandleKeyDown = (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return
    event.preventDefault()
    onMove(event.key === "ArrowUp" ? -1 : 1, "handle")
  }

  const className = [
    "todo-item",
    `priority-${todo.priority}`,
    todo.isCompleted && "is-completed",
    isOverdue(todo, today) && "is-overdue",
    dragClass,
  ].filter(Boolean).join(" ")

  if (isEditing) {
    return (
      <li className={className} data-todo-id={todo.id}>
        <EditForm todo={todo} categories={categories} onSave={onSave} onCancel={onCancel} />
      </li>
    )
  }

  return (
    <li className={className} data-todo-id={todo.id}>
      {canReorder && (
        <button
          type="button"
          className="icon-button drag-handle"
          data-control="handle"
          aria-label={`Reorder "${todo.task}". Drag, or press the up and down arrow keys.`}
          onPointerDown={onDragStart}
          onKeyDown={onHandleKeyDown}
        >
          <GripIcon />
        </button>
      )}
      <input
        type="checkbox"
        id={checkboxId}
        data-control="toggle"
        checked={todo.isCompleted}
        onChange={onToggle}
      />
      <div className="todo-text">
        <label htmlFor={checkboxId}>{todo.task}</label>
        {(due || todo.priority !== "normal" || todo.category) && (
          <ul className="todo-meta">
            {due && <li className="badge due">{due}</li>}
            {todo.priority !== "normal" && (
              <li className={`badge priority`}>{todo.priority === "high" ? "High priority" : "Low priority"}</li>
            )}
            {todo.category && <li className="badge category">{todo.category}</li>}
          </ul>
        )}
      </div>
      <div className="todo-actions">
        {canReorder && (
          <>
            <button type="button" className="icon-button" data-control="up" disabled={isFirst}
              aria-label={`Move "${todo.task}" up`} onClick={() => onMove(-1, "up")}>
              <UpIcon />
            </button>
            <button type="button" className="icon-button" data-control="down" disabled={isLast}
              aria-label={`Move "${todo.task}" down`} onClick={() => onMove(1, "down")}>
              <DownIcon />
            </button>
          </>
        )}
        <button type="button" className="icon-button" data-control="edit"
          aria-label={`Edit "${todo.task}"`} onClick={onStartEdit}>
          <EditIcon />
        </button>
        <button type="button" className="icon-button" data-control="delete"
          aria-label={`Delete "${todo.task}"`} onClick={onDelete}>
          <CloseIcon />
        </button>
      </div>
    </li>
  )
}
