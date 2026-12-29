const MAX_TODOS = 1000
const MAX_TASK_LENGTH = 500
const MAX_CATEGORY_LENGTH = 40
const PRIORITIES = ['low', 'normal', 'high']

function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

// Returns { todos } with only known fields, or { error } describing the first problem.
function sanitizeTodos(input) {
  if (!Array.isArray(input)) return { error: 'todos must be an array' }
  if (input.length > MAX_TODOS) return { error: `You can keep up to ${MAX_TODOS} tasks` }

  const todos = []
  for (const item of input) {
    if (!item || typeof item !== 'object') return { error: 'Each task must be an object' }

    const { _id, task, isCompleted = false, dueDate = '', priority = 'normal', category = '' } = item

    if (typeof task !== 'string' || !task.trim() || task.trim().length > MAX_TASK_LENGTH) {
      return { error: `Task text must be 1 to ${MAX_TASK_LENGTH} characters` }
    }
    if (typeof isCompleted !== 'boolean') return { error: 'isCompleted must be true or false' }
    if (dueDate !== '' && (typeof dueDate !== 'string' || !isRealDate(dueDate))) {
      return { error: 'dueDate must be empty or a date in YYYY-MM-DD form' }
    }
    if (!PRIORITIES.includes(priority)) return { error: 'priority must be low, normal or high' }
    if (typeof category !== 'string' || category.trim().length > MAX_CATEGORY_LENGTH) {
      return { error: `Category can be up to ${MAX_CATEGORY_LENGTH} characters` }
    }

    const todo = { task: task.trim(), isCompleted, dueDate, priority, category: category.trim() }
    if (typeof _id === 'string' && /^[a-f0-9]{24}$/i.test(_id)) todo._id = _id
    todos.push(todo)
  }
  return { todos }
}

// Returns the reason a password is rejected, or null if it is acceptable.
function passwordProblem(password) {
  if (password.length <= 8) return 'Password must be longer than 8 characters.'
  if (!/\d/.test(password)) return 'Password must include at least one number.'
  if (!/[a-z]/.test(password)) return 'Password must include at least one lowercase letter.'
  if (!/[A-Z]/.test(password)) return 'Password must include at least one uppercase letter.'
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) return 'Password must include a special character.'
  if (/\s/.test(password)) return 'Password cannot contain spaces.'
  return null
}

module.exports = { sanitizeTodos, passwordProblem, MAX_TODOS, PRIORITIES }
