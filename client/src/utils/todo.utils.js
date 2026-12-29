import axios from "axios"
import { normalizeTodos, toApiTodo } from "./todos"

const config = (authToken) => ({
  headers: { Authorization: `Bearer ${authToken}` },
  timeout: 15000,
})

export const fetchUsersTodos = async (userId, authToken) => {
  const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/${userId}/todos`, config(authToken))
  return normalizeTodos(response.data.todos)
}

export const saveTodos = async (todos, authToken) => {
  await axios.put(
    `${process.env.REACT_APP_API_URL}/api/save-todos`,
    { todos: todos.map(toApiTodo) },
    config(authToken)
  )
}
