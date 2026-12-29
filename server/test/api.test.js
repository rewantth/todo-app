const { after, before, beforeEach, describe, mock, test } = require('node:test')
const assert = require('node:assert/strict')

process.env.TOKEN_SECRET = 'test-secret'
process.env.ORIGIN = 'http://localhost:3000'

const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const createApp = require('../app')
const User = require('../models/User.model')

// The database is stubbed: these tests cover the HTTP layer and need no MongoDB.
const ME = '0123456789abcdef01234567'
const SOMEONE_ELSE = 'fedcba9876543210fedcba98'
const token = jwt.sign({ _id: ME, email: 'me@example.com' }, 'test-secret', { algorithm: 'HS256' })

let server
let base

before(async () => {
  server = createApp().listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => server.close())
beforeEach(() => mock.restoreAll())

const stub = (method, implementation = async () => null) =>
  mock.method(User, method, implementation).mock

async function call(method, path, { body, auth, raw } = {}) {
  const response = await fetch(base + path, {
    method,
    redirect: 'manual',
    headers: {
      ...(body || raw ? { 'Content-Type': 'application/json' } : {}),
      ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
    },
    body: raw || (body && JSON.stringify(body)),
  })
  return { status: response.status, body: await response.json() }
}

const newUser = { firstname: 'Ada', lastname: 'Lovelace', email: 'ada@example.com', password: 'Str0ng!pass' }

describe('signup', () => {
  test('a missing field gets a 400 and the server keeps running', async () => {
    const { password, ...withoutPassword } = newUser
    assert.equal((await call('POST', '/auth/signup', { body: withoutPassword })).status, 400)
    assert.equal((await call('POST', '/auth/signup', { body: {} })).status, 400)
  })

  test('rejects a weak password', async () => {
    const { status, body } = await call('POST', '/auth/signup', { body: { ...newUser, password: 'short' } })
    assert.equal(status, 400)
    assert.match(body.message, /longer than 8/)
  })

  test('rejects a taken email', async () => {
    stub('findOne', async () => ({ email: newUser.email }))
    assert.equal((await call('POST', '/auth/signup', { body: newUser })).status, 409)
  })

  test('reports a taken email when two signups race', async () => {
    stub('findOne')
    stub('create', async () => { throw Object.assign(new Error('duplicate'), { code: 11000 }) })
    assert.equal((await call('POST', '/auth/signup', { body: newUser })).status, 409)
  })

  test('stores a bcrypt hash, never the password', async () => {
    stub('findOne')
    const create = stub('create', async doc => doc)
    const { status, body } = await call('POST', '/auth/signup', { body: newUser })
    assert.equal(status, 201)
    const stored = create.calls[0].arguments[0].password
    assert.equal(await bcrypt.compare(newUser.password, stored), true)
    assert.equal(JSON.stringify(body).includes(stored), false)
  })
})

describe('login', () => {
  const account = { _id: ME, firstname: 'Ada', lastname: 'Lovelace', email: newUser.email, password: bcrypt.hashSync(newUser.password, 4) }

  test('never passes a query object to the database', async () => {
    const findOne = stub('findOne')
    const { status } = await call('POST', '/auth/login', { body: { email: { $ne: null }, password: 'x' } })
    assert.equal(status, 400)
    assert.equal(findOne.callCount(), 0)
  })

  test('answers the same for an unknown email and a wrong password', async () => {
    stub('findOne')
    const unknown = await call('POST', '/auth/login', { body: { email: 'no@example.com', password: 'x' } })
    mock.restoreAll()
    stub('findOne', async () => account)
    const wrong = await call('POST', '/auth/login', { body: { email: account.email, password: 'x' } })
    assert.equal(unknown.status, 401)
    assert.deepEqual(wrong, unknown)
  })

  test('returns a token that /auth/verify accepts', async () => {
    stub('findOne', async () => account)
    const { body } = await call('POST', '/auth/login', { body: { email: account.email, password: newUser.password } })
    const verified = await call('GET', '/auth/verify', { auth: body.authToken })
    assert.equal(verified.status, 200)
    assert.equal(verified.body._id, ME)
    assert.equal('password' in verified.body, false)
  })
})

describe('tasks', () => {
  test('need a valid token', async () => {
    for (const auth of [undefined, 'nonsense']) {
      assert.equal((await call('GET', `/api/${ME}/todos`, { auth })).status, 401)
      assert.equal((await call('PUT', '/api/save-todos', { auth, body: { todos: [] } })).status, 401)
    }
  })

  test("cannot be read using another user's id", async () => {
    const findById = stub('findById', async () => ({ todos: [{ task: 'private' }] }))
    const { status, body } = await call('GET', `/api/${SOMEONE_ELSE}/todos`, { auth: token })
    assert.equal(status, 403)
    assert.equal(findById.callCount(), 0)
    assert.equal(JSON.stringify(body).includes('private'), false)
  })

  test('can be read by their owner', async () => {
    stub('findById', async () => ({ todos: [{ task: 'mine' }] }))
    const { status, body } = await call('GET', `/api/${ME}/todos`, { auth: token })
    assert.equal(status, 200)
    assert.deepEqual(body.todos, [{ task: 'mine' }])
  })

  test('are saved in order with due date, priority and category', async () => {
    const update = stub('findByIdAndUpdate', async (id, change) => change)
    const todos = [
      { task: ' Second ', isCompleted: true, dueDate: '2030-02-28', priority: 'high', category: ' Work ', admin: true },
      { _id: ME, task: 'First' },
    ]
    const { status, body } = await call('PUT', '/api/save-todos', { auth: token, body: { todos } })
    assert.equal(status, 200)
    assert.deepEqual(body.todos, [
      { task: 'Second', isCompleted: true, dueDate: '2030-02-28', priority: 'high', category: 'Work' },
      { _id: ME, task: 'First', isCompleted: false, dueDate: '', priority: 'normal', category: '' },
    ])
    const [id, , options] = update.calls[0].arguments
    assert.equal(id, ME)
    assert.deepEqual(options, { new: true, runValidators: true })
  })

  test('are rejected when malformed, without touching the database', async () => {
    const update = stub('findByIdAndUpdate')
    const bad = [
      undefined,
      'text',
      [null],
      [{ task: '   ' }],
      [{ task: 'x', isCompleted: 'yes' }],
      [{ task: 'x', dueDate: '2030-02-30' }],
      [{ task: 'x', priority: 'urgent' }],
      [{ task: 'x', category: 'c'.repeat(41) }],
      Array.from({ length: 1001 }, () => ({ task: 'x' })),
    ]
    for (const todos of bad) {
      const { status } = await call('PUT', '/api/save-todos', { auth: token, body: { todos } })
      assert.equal(status, 400)
    }
    assert.equal(update.callCount(), 0)
  })

  test('a database failure gives a 500, not a hung request', async () => {
    stub('findByIdAndUpdate', async () => { throw new Error('down') })
    mock.method(console, 'error', () => {})
    const { status } = await call('PUT', '/api/save-todos', { auth: token, body: { todos: [] } })
    assert.equal(status, 500)
  })
})

test('broken JSON gets a 400', async () => {
  assert.equal((await call('POST', '/auth/login', { raw: '{oops' })).status, 400)
})

test('the schema keeps the new task fields and fills defaults', () => {
  const user = new User({
    firstname: 'a', lastname: 'b', email: 'c@example.com', password: 'x',
    todos: [{ task: 'old', isCompleted: false }, { task: 'new', dueDate: '2030-01-01', priority: 'low', category: 'Home' }],
  })
  assert.equal(user.validateSync(), undefined)
  const [old, updated] = user.toObject().todos
  assert.deepEqual([old.dueDate, old.priority, old.category], ['', 'normal', ''])
  assert.deepEqual([updated.dueDate, updated.priority, updated.category], ['2030-01-01', 'low', 'Home'])
})
