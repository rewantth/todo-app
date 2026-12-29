import { useCallback, useEffect, useRef, useState } from "react"
import { fetchUsersTodos, saveTodos } from "../utils/todo.utils"

// Tasks for a signed-in user, stored by the API.
export function useAccountTodos(userId, authToken, onSessionExpired) {
  const [todos, setTodos] = useState([])
  const [loadState, setLoadState] = useState("loading")
  const [saveState, setSaveState] = useState("idle")
  const [attempt, setAttempt] = useState(0)

  const todosRef = useRef([])
  const pending = useRef(null)
  const inFlight = useRef(false)

  useEffect(() => {
    let cancelled = false
    setLoadState("loading")
    fetchUsersTodos(userId, authToken)
      .then((list) => {
        if (cancelled) return
        todosRef.current = list
        setTodos(list)
        setLoadState("ready")
      })
      .catch((error) => {
        if (cancelled) return
        if (error.response?.status === 401) onSessionExpired()
        else setLoadState("error")
      })
    return () => {
      cancelled = true
    }
  }, [userId, authToken, attempt, onSessionExpired])

  // One request at a time, always with the newest list. Parallel requests could
  // arrive out of order and leave an older list on the server.
  const flush = useCallback(async () => {
    if (inFlight.current) return
    inFlight.current = true
    while (pending.current) {
      const batch = pending.current
      pending.current = null
      setSaveState("saving")
      try {
        await saveTodos(batch, authToken)
      } catch (error) {
        pending.current = pending.current || batch
        inFlight.current = false
        setSaveState("error")
        if (error.response?.status === 401) onSessionExpired()
        return
      }
    }
    inFlight.current = false
    setSaveState("saved")
  }, [authToken, onSessionExpired])

  const update = useCallback(
    (change) => {
      todosRef.current = change(todosRef.current)
      setTodos(todosRef.current)
      pending.current = todosRef.current
      flush()
    },
    [flush]
  )

  useEffect(() => {
    if (saveState !== "saving" && saveState !== "error") return undefined
    const warn = (event) => {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [saveState])

  const reload = useCallback(() => setAttempt((value) => value + 1), [])

  return { todos, update, loadState, saveState, retry: flush, reload }
}
