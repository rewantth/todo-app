const express = require("express")
const router = express.Router()
const bcrypt = require('bcrypt')
const jwt = require("jsonwebtoken")
const User = require("../models/User.model")
const { isAuthenticated } = require("./../middlewares/jwt.middlewares")
const { passwordProblem } = require("../utils/validate")

const saltRounds = 12

// Request bodies are untrusted: an object such as { "$ne": null } must never reach a query.
const areFilledStrings = (...values) => values.every(value => typeof value === 'string' && value.trim())

router.post("/signup", async (req, res, next) => {
  const { firstname, lastname, email, password } = req.body || {}

  if (!areFilledStrings(firstname, lastname, email, password)) {
    return res.status(400).json({ message: "First name, last name, email and password are required." })
  }

  const problem = passwordProblem(password)
  if (problem) return res.status(400).json({ message: problem })

  const emailTaken = () => res.status(409).json({ message: "User with that email already exists" })

  try {
    if (await User.findOne({ email })) return emailTaken()

    const hashedPassword = await bcrypt.hash(password, saltRounds)
    await User.create({ firstname, lastname, email, password: hashedPassword })

    res.status(201).json({ message: "User successfully created", user: { firstname, lastname, email } })
  } catch (error) {
    // Two signups for the same email at once: the unique index rejects the second.
    if (error.code === 11000) return emailTaken()
    next(error)
  }
})

router.post('/login', async (req, res, next) => {
  const { email, password } = req.body || {}

  if (!areFilledStrings(email, password)) {
    return res.status(400).json({ message: 'Email and password are required.' })
  }

  try {
    const foundUser = await User.findOne({ email })
    // Same answer for an unknown email and a wrong password.
    if (!foundUser || !(await bcrypt.compare(password, foundUser.password))) {
      return res.status(401).json({ message: 'Wrong email or password' })
    }

    const { _id, firstname, lastname } = foundUser
    const authToken = jwt.sign(
      { _id, firstname, lastname, email: foundUser.email },
      process.env.TOKEN_SECRET,
      { algorithm: 'HS256', expiresIn: "8h" }
    )
    res.status(200).json({ authToken })
  } catch (error) {
    next(error)
  }
})

// GET  /auth/verify  -  Used to verify JWT stored on the client
router.get('/verify', isAuthenticated, (req, res) => {
  res.status(200).json(req.payload)
})

module.exports = router
