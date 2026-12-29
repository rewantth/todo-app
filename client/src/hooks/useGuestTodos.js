import { useCallback, useEffect, useRef, useState } from "react"
import { normalizeTodos } from "../utils/todos"
import { readStorage, writeStorage } from "../utils/storage"

export const GUEST_STORAGE_KEY = "todo-app:guest-tasks"

function readGuestTodos() {
  try {
    return normalizeTodos(JSON.parse(readStorage(GUEST_STORAGE_KEY)))
  } catch {
    return []
  }
}

// Tasks for people without an account. They live in this browser only.
export function useGuestTodos() {
  const [todos, setTodos] = useState(readGuestTodos)
  const [saveState, setSaveState] = useState("idle")
  const todosRef = useRef(todos)

  const update = useCallback((change) => {
    todosRef.current = change(todosRef.current)
    setTodos(todosRef.current)
    const stored = writeStorage(GUEST_STORAGE_KEY, JSON.stringify(todosRef.current))
    setSaveState(stored ? "saved" : "error")
  }, [])

  // Keep two open tabs from overwriting each other.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== GUEST_STORAGE_KEY) return
      todosRef.current = readGuestTodos()
      setTodos(todosRef.current)
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const retry = useCallback(() => update((list) => list), [update])

  return { todos, update, saveState, retry }
}
