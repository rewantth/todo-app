import { act, renderHook, waitFor } from "@testing-library/react"
import { fetchUsersTodos, saveTodos } from "../utils/todo.utils"
import { addTodo } from "../utils/todos"
import { useAccountTodos } from "./useAccountTodos"

jest.mock("../utils/todo.utils")

const onExpired = jest.fn()
const deferred = () => {
  let resolve
  let reject
  const promise = new Promise((ok, fail) => {
    resolve = ok
    reject = fail
  })
  return { promise, resolve, reject }
}

async function setup() {
  const view = renderHook(() => useAccountTodos("u1", "token", onExpired))
  await waitFor(() => expect(view.result.current.loadState).toBe("ready"))
  const add = (task) => act(() => view.result.current.update((list) => addTodo(list, { task })))
  return { ...view, add }
}

const savedTasks = (call) => saveTodos.mock.calls[call][0].map((todo) => todo.task)

beforeEach(() => {
  fetchUsersTodos.mockResolvedValue([])
})

test("does not save just because the list was loaded", async () => {
  await setup()
  expect(saveTodos).not.toHaveBeenCalled()
})

test("sends one save at a time and ends with the newest list", async () => {
  const first = deferred()
  saveTodos.mockReturnValueOnce(first.promise).mockResolvedValue()
  const { result, add } = await setup()

  add("one")
  add("two")
  add("three")
  expect(saveTodos).toHaveBeenCalledTimes(1)

  await act(async () => first.resolve())
  expect(saveTodos).toHaveBeenCalledTimes(2)
  expect(savedTasks(1)).toEqual(["one", "two", "three"])
  expect(result.current.saveState).toBe("saved")
})

test("reports a failed save and can retry it", async () => {
  saveTodos.mockRejectedValueOnce(new Error("offline")).mockResolvedValue()
  const { result, add } = await setup()

  add("keep me")
  await waitFor(() => expect(result.current.saveState).toBe("error"))
  await act(async () => result.current.retry())
  expect(savedTasks(1)).toEqual(["keep me"])
  expect(result.current.saveState).toBe("saved")
})

test("ends the session when the server rejects the token", async () => {
  saveTodos.mockRejectedValue({ response: { status: 401 } })
  const { add } = await setup()
  add("x")
  await waitFor(() => expect(onExpired).toHaveBeenCalled())
})

test("shows a load error instead of an empty list", async () => {
  fetchUsersTodos.mockRejectedValue(new Error("offline"))
  const { result } = renderHook(() => useAccountTodos("u1", "token", onExpired))
  await waitFor(() => expect(result.current.loadState).toBe("error"))
  expect(saveTodos).not.toHaveBeenCalled()
})
