require('dotenv').config()

const missing = ['MONGO_URI', 'TOKEN_SECRET'].filter(name => !process.env[name])
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(', ')}. See server/.env.example.`)
  process.exit(1)
}

require("./db")
const createApp = require('./app')

const port = process.env.PORT || 5000

createApp().listen(port, '0.0.0.0', () => {
  console.log("-------------------- Server is listening on port: ", port, " --------------------")
})
