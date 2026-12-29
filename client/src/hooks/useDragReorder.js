import { useCallback, useEffect, useState } from "react"

// Drag and drop built on pointer events, so it works with a mouse, a pen and touch.
export function useDragReorder(onDrop) {
  const [drag, setDrag] = useState({ dragId: null, overId: null })
  const { dragId } = drag

  const start = useCallback((id, event) => {
    if (event.button > 0) return
    event.preventDefault()
    setDrag({ dragId: id, overId: id })
  }, [])

  useEffect(() => {
    if (!dragId) return undefined
    let overId = dragId

    const onMove = (event) => {
      const row = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-todo-id]")
      overId = row ? row.dataset.todoId : dragId
      setDrag({ dragId, overId })
    }
    const finish = (drop) => {
      setDrag({ dragId: null, overId: null })
      if (drop && overId !== dragId) onDrop(dragId, overId)
    }
    const onUp = () => finish(true)
    const onCancel = () => finish(false)
    const onKey = (event) => event.key === "Escape" && finish(false)

    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onCancel)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onCancel)
      window.removeEventListener("keydown", onKey)
    }
  }, [dragId, onDrop])

  return { ...drag, start }
}
