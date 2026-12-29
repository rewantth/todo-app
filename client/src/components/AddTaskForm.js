import { forwardRef, useState } from "react"
import { MAX_TASK_LENGTH } from "../utils/todos"
import { TaskFields } from "./TaskFields"

const EMPTY = { task: "", dueDate: "", priority: "normal", category: "" }

// onAdd returns an error message, or an empty string when the task was added.
export const AddTaskForm = forwardRef(({ onAdd, categories }, inputRef) => {
  const [values, setValues] = useState(EMPTY)
  const [error, setError] = useState("")

  const change = (changes) => {
    setValues((current) => ({ ...current, ...changes }))
    setError("")
  }

  const submit = (event) => {
    event.preventDefault()
    const problem = onAdd(values)
    setError(problem)
    if (!problem) setValues(EMPTY)
    inputRef.current?.focus()
  }

  return (
    <form className="add-form" aria-label="Add a task" onSubmit={submit} noValidate>
      <div className="add-row">
        <label htmlFor="new-task" className="sr-only">New task</label>
        <input
          ref={inputRef}
          id="new-task"
          type="text"
          placeholder="What needs doing?"
          maxLength={MAX_TASK_LENGTH}
          autoComplete="off"
          value={values.task}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "new-task-error" : undefined}
          onChange={(event) => change({ task: event.target.value })}
        />
        <button type="submit" className="main-button">Add task</button>
      </div>
      <TaskFields idPrefix="new" values={values} onChange={change} categories={categories} />
      {error && <p id="new-task-error" className="field-error" role="alert">{error}</p>}
    </form>
  )
})
