const express = require('express')
const cors = require("cors")
const { isAuthenticated, handleJWTError } = require('./middlewares/jwt.middlewares')
const authRoutes = require("./routes/auth.routes")
const indexRoutes = require("./routes/index.routes")
const todoRoutes = require("./routes/todo.routes")
const addErrorHandlers = require("./error-handling")

// Environment variables must be loaded before this module is required.
function createApp() {
  const app = express()

  // Only allow requests from the React frontend
  app.use(cors({ origin: process.env.ORIGIN }))
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: false }))

  app.use("/auth", authRoutes)
  app.use("/api", indexRoutes)
  app.use("/api", isAuthenticated, todoRoutes)

  app.use(handleJWTError)
  addErrorHandlers(app)

  return app
}

module.exports = createApp
